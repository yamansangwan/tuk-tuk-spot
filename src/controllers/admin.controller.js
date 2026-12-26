// Phase 4: Admin-only moderation routes (protected by protect + authorize("admin"))

async function listOpenReports(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Admin reports queue is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[admin.listOpenReports] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function resolveReport(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Admin report resolution is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[admin.resolveReport] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function toggleBanUser(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Admin user moderation is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[admin.toggleBanUser] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

module.exports = {
  listOpenReports,
  resolveReport,
  toggleBanUser,
};
