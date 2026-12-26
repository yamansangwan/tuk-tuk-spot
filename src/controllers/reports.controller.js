// Phase 4: Community flagging/reporting for fake, duplicate, or closed spots

async function createReport(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Report a spot is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[reports.createReport] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

module.exports = {
  createReport,
};
