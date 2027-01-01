const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { env } = require("../config/env");
const User = require("../models/user.model");

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? "none" : "lax",
};

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function createAccessToken(user) {
  return jwt.sign(
    { type: "access", version: user.tokenVersion },
    env.jwtAccessSecret,
    {
      subject: user._id.toString(),
      expiresIn: env.jwtAccessExpiresIn,
      issuer: "tuk-tuk-spot",
      audience: "tuk-tuk-spot",
    }
  );
}

function createRefreshToken(user) {
  return jwt.sign(
    { type: "refresh", version: user.tokenVersion },
    env.jwtRefreshSecret,
    {
      subject: user._id.toString(),
      expiresIn: env.jwtRefreshExpiresIn,
      issuer: "tuk-tuk-spot",
      audience: "tuk-tuk-spot",
    }
  );
}

function setAuthCookies(res, user) {
  res.cookie("token", createAccessToken(user), {
    ...COOKIE_OPTIONS,
    path: "/api",
    maxAge: env.jwtAccessExpiresMs,
  });
  res.cookie("refresh_token", createRefreshToken(user), {
    ...COOKIE_OPTIONS,
    path: "/api/auth",
    maxAge: env.jwtRefreshExpiresMs,
  });
}

function clearAuthCookies(res) {
  res.clearCookie("token", { ...COOKIE_OPTIONS, path: "/api" });
  res.clearCookie("access_token", { ...COOKIE_OPTIONS, path: "/api" });
  res.clearCookie("refresh_token", { ...COOKIE_OPTIONS, path: "/api/auth" });
}

function normalizedEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function isValidEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function registerUser(req, res) {
  try {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = normalizedEmail(body.email);
    const password = body.password;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required.",
      });
    }
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        message: "Name must be between 2 and 80 characters.",
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters.",
      });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Password is too long. Use at most 72 bytes." });
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: "Database is unavailable. Please try again shortly." });
    }
    const existingUser = await User.exists({ email });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS || 12);
    const user = await User.create({ name, email, passwordHash });
    setAuthCookies(res, user);
    return res.status(201).json({
      message: "Account created successfully.",
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 11000 && (error.keyPattern?.email || error.keyValue?.email)) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    if (error.code === 11000) {
      console.error("[auth] Registration blocked by a database index:", error.message);
      return res.status(500).json({ message: "Account creation is blocked by a database configuration issue. Please contact support." });
    }
    console.error("[auth] Registration error:", error.message);
    return res.status(500).json({ message: "Unable to create the account right now." });
  }
}

async function loginUser(req, res) {
  try {
    const body = req.body || {};
    const email = normalizedEmail(body.email);
    const password = body.password;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (typeof password !== "string") {
      return res.status(400).json({ message: "Password must be a string." });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: "Database is unavailable. Please try again shortly." });
    }
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    if (user.isBanned) {
      return res.status(403).json({ message: "This account is disabled." });
    }

    user.tokenVersion += 1;
    await user.save();
    setAuthCookies(res, user);
    return res.status(200).json({
      message: "Login successful.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("[auth] Login error:", error.message);
    return res.status(500).json({ message: "Unable to log in right now." });
  }
}

async function refreshSession(req, res) {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) {
      return res.status(401).json({ message: "Authentication required." });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtRefreshSecret, {
        issuer: "tuk-tuk-spot",
        audience: "tuk-tuk-spot",
      });
    } catch {
      clearAuthCookies(res);
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    if (
      payload.type !== "refresh" ||
      typeof payload.sub !== "string" ||
      !mongoose.isValidObjectId(payload.sub) ||
      !Number.isInteger(payload.version)
    ) {
      clearAuthCookies(res);
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    const user = await User.findById(payload.sub).select(
      "name email role isBanned tokenVersion"
    );
    if (!user || user.isBanned || user.tokenVersion !== payload.version) {
      clearAuthCookies(res);
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    setAuthCookies(res, user);
    return res.status(200).json({
      message: "Session refreshed.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("[auth] Session refresh error:", error.message);
    return res.status(500).json({ message: "Unable to refresh the session right now." });
  }
}

function getCurrentUser(req, res) {
  return res.status(200).json({ message: "Authenticated user.", user: req.user });
}

function logoutUser(_req, res) {
  try {
    clearAuthCookies(res);
    return res.status(200).json({ message: "Logged out successfully." });
  } catch (error) {
    console.error("[auth] Logout error:", error.message);
    return res.status(500).json({ message: "Unable to log out right now." });
  }
}

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  refreshSession,
  getCurrentUser,
};
