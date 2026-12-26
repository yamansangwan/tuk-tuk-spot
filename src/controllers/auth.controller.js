// Phase 2: Register, Login, Logout, Refresh Token, Get Current User (/me)
// Future upgrade: Google OAuth login can be added alongside token auth.

async function register(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "User registration is planned for Phase 2.",
      data: null,
    });
  } catch (error) {
    console.error("[auth.register] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function login(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "User login is planned for Phase 2.",
      data: null,
    });
  } catch (error) {
    console.error("[auth.login] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function logout(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "User logout is planned for Phase 2.",
      data: null,
    });
  } catch (error) {
    console.error("[auth.logout] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function refreshSession(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Token refresh is planned for Phase 2.",
      data: null,
    });
  } catch (error) {
    console.error("[auth.refreshSession] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function getCurrentUser(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Current user profile is planned for Phase 2.",
      data: null,
    });
  } catch (error) {
    console.error("[auth.getCurrentUser] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

module.exports = {
  register,
  login,
  logout,
  refreshSession,
  getCurrentUser,
};
