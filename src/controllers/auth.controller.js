import { sendNotImplemented } from "../utils/ApiResponse.js";

// Phase 2: Register, Login, Logout, Refresh Token, Get Current User (/me)
// Future improvement: Google OAuth sign-in can be added alongside token auth.

export const register = (_req, res) =>
  sendNotImplemented(res, "User registration");

export const login = (_req, res) =>
  sendNotImplemented(res, "User login");

export const logout = (_req, res) =>
  sendNotImplemented(res, "User logout");

export const refreshSession = (_req, res) =>
  sendNotImplemented(res, "Token refresh");

export const getCurrentUser = (_req, res) =>
  sendNotImplemented(res, "Current user profile");
