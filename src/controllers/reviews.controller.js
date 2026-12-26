// Phase 4: Reviews & ratings for auto stands (one review per user per spot)

async function listReviewsBySpot(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "List spot reviews is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[reviews.listReviewsBySpot] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function createReview(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Create review is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[reviews.createReview] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function deleteReview(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Delete review is planned for Phase 4.",
      data: null,
    });
  } catch (error) {
    console.error("[reviews.deleteReview] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

module.exports = {
  listReviewsBySpot,
  createReview,
  deleteReview,
};
