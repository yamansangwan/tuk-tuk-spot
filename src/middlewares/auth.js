const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { env } = require("../config/env");
const { ApiError } = require("../utils/ApiError");
const User = require("../models/user.model");

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.jwtAccessSecret, {
      issuer: "tuk-tuk-spot",
      audience: "tuk-tuk-spot",
    });
  } catch {
    throw new ApiError(401, "Authentication required.");
  }
}

async function protect(req, _res, next) {
  const token = req.cookies?.token || req.cookies?.access_token;
  if (!token) {
    throw new ApiError(401, "Authentication required.");
  }

  const payload = verifyAccessToken(token);
  if (
    payload.type !== "access" ||
    typeof payload.sub !== "string" ||
    !mongoose.isValidObjectId(payload.sub) ||
    !Number.isInteger(payload.version)
  ) {
    throw new ApiError(401, "Authentication required.");
  }

  const user = await User.findById(payload.sub).select(
    "name email role isBanned tokenVersion"
  );
  if (!user || user.isBanned || user.tokenVersion !== payload.version) {
    throw new ApiError(401, "Authentication required.");
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
  return next();
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required."));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, "You do not have permission to perform this action.")
      );
    }
    return next();
  };
}

module.exports = {
  protect,
  authorize,
};
