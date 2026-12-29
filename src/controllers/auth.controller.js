const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { env } = require("../config/env");
const { ApiError } = require("../utils/ApiError");
const User = require("../models/user.model");

const ACCESS_COOKIE = "access_token";
const REFRESH_COOKIE = "refresh_token";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax",
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 12;

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createTokens(user) {
  const claims = {
    type: "access",
    version: user.tokenVersion,
  };
  const accessToken = jwt.sign(claims, env.jwtAccessSecret, {
    subject: user._id.toString(),
    expiresIn: env.jwtAccessExpiresIn,
    issuer: "tuk-tuk-spot",
    audience: "tuk-tuk-spot",
  });
  const refreshToken = jwt.sign(
    { type: "refresh", version: user.tokenVersion },
    env.jwtRefreshSecret,
    {
      subject: user._id.toString(),
      expiresIn: env.jwtRefreshExpiresIn,
      issuer: "tuk-tuk-spot",
      audience: "tuk-tuk-spot",
      jwtid: crypto.randomBytes(16).toString("hex"),
    }
  );
  return { accessToken, refreshToken };
}

function setSessionCookies(res, accessToken, refreshToken) {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...COOKIE_OPTIONS,
    path: "/api",
    maxAge: env.jwtAccessExpiresMs,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...COOKIE_OPTIONS,
    path: "/api/auth",
    maxAge: env.jwtRefreshExpiresMs,
  });
}

function clearSessionCookies(res) {
  res.clearCookie(ACCESS_COOKIE, { ...COOKIE_OPTIONS, path: "/api" });
  res.clearCookie(REFRESH_COOKIE, { ...COOKIE_OPTIONS, path: "/api/auth" });
}

function verifyToken(token, secret, type) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret, {
      issuer: "tuk-tuk-spot",
      audience: "tuk-tuk-spot",
    });
    if (
      payload.type !== type ||
      typeof payload.sub !== "string" ||
      !mongoose.isValidObjectId(payload.sub) ||
      !Number.isInteger(payload.version)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function validateCredentials(name, email, password, requireName) {
  if (requireName && (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80)) {
    throw new ApiError(400, "Name must be between 2 and 80 characters.");
  }
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    throw new ApiError(400, "Enter a valid email address.");
  }
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new ApiError(400, "Password must be 12–72 UTF-8 bytes long.");
  }
}

async function register(req, res) {
  const { name, email, password } = req.body || {};
  validateCredentials(name, email, password, true);

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const user = new User({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    role: "contributor",
  });
  const tokens = createTokens(user);
  user.refreshTokenHash = hashToken(tokens.refreshToken);

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "An account with this email already exists.");
    }
    throw error;
  }

  setSessionCookies(res, tokens.accessToken, tokens.refreshToken);
  return res.status(201).json({
    success: true,
    message: "Account created.",
    data: { user: publicUser(user) },
  });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  validateCredentials(undefined, email, password, false);

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+passwordHash"
  );
  let passwordMatches = false;
  if (user) {
    passwordMatches = await bcrypt.compare(password, user.passwordHash);
  } else {
    await bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  if (!user || !passwordMatches) {
    throw new ApiError(401, "Invalid email or password.");
  }
  if (user.isBanned) {
    throw new ApiError(403, "This account is disabled.");
  }

  user.tokenVersion += 1;
  const tokens = createTokens(user);
  user.refreshTokenHash = hashToken(tokens.refreshToken);
  await user.save();
  setSessionCookies(res, tokens.accessToken, tokens.refreshToken);

  return res.status(200).json({
    success: true,
    message: "Signed in.",
    data: { user: publicUser(user) },
  });
}

async function logout(req, res) {
  const payload =
    verifyToken(req.cookies?.access_token, env.jwtAccessSecret, "access") ||
    verifyToken(req.cookies?.refresh_token, env.jwtRefreshSecret, "refresh");

  if (payload) {
    await User.updateOne(
      { _id: payload.sub, tokenVersion: payload.version },
      {
        $inc: { tokenVersion: 1 },
        $set: { refreshTokenHash: null },
      }
    );
  }

  clearSessionCookies(res);
  return res.status(200).json({
    success: true,
    message: "Signed out.",
    data: null,
  });
}

async function refreshSession(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  const payload = verifyToken(token, env.jwtRefreshSecret, "refresh");
  if (!payload) {
    clearSessionCookies(res);
    throw new ApiError(401, "Session expired. Please sign in again.");
  }

  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  const suppliedHash = hashToken(token);
  const storedHashBytes = Buffer.from(user?.refreshTokenHash || "", "hex");
  const suppliedHashBytes = Buffer.from(suppliedHash, "hex");
  const refreshTokenMatches =
    storedHashBytes.length === suppliedHashBytes.length &&
    storedHashBytes.length > 0 &&
    crypto.timingSafeEqual(storedHashBytes, suppliedHashBytes);
  if (
    !user ||
    user.isBanned ||
    user.tokenVersion !== payload.version ||
    !refreshTokenMatches
  ) {
    clearSessionCookies(res);
    throw new ApiError(401, "Session expired. Please sign in again.");
  }

  const tokens = createTokens(user);
  const updated = await User.updateOne(
    {
      _id: user._id,
      tokenVersion: payload.version,
      refreshTokenHash: user.refreshTokenHash,
    },
    { $set: { refreshTokenHash: hashToken(tokens.refreshToken) } }
  );
  if (updated.modifiedCount !== 1) {
    clearSessionCookies(res);
    throw new ApiError(401, "Session expired. Please sign in again.");
  }

  setSessionCookies(res, tokens.accessToken, tokens.refreshToken);
  return res.status(200).json({
    success: true,
    message: "Session refreshed.",
    data: { user: publicUser(user) },
  });
}

async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    message: "Current user.",
    data: { user: req.user },
  });
}

module.exports = {
  register,
  login,
  logout,
  refreshSession,
  getCurrentUser,
};
