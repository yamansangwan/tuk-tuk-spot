// Phase 3: Auto/Tuk-Tuk Spots CRUD, 2dsphere geo search, and "Confirm Active"
// Phase 4: Cloudinary photo upload integration

async function listNearbySpots(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Nearby spots geo-search is planned for Phase 3.",
      data: null,
    });
  } catch (error) {
    console.error("[spots.listNearbySpots] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function getSpotById(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Spot details endpoint is planned for Phase 3.",
      data: null,
    });
  } catch (error) {
    console.error("[spots.getSpotById] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function createSpot(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Create auto spot endpoint is planned for Phase 3.",
      data: null,
    });
  } catch (error) {
    console.error("[spots.createSpot] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function updateSpot(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Update auto spot endpoint is planned for Phase 3.",
      data: null,
    });
  } catch (error) {
    console.error("[spots.updateSpot] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function deleteSpot(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Delete auto spot endpoint is planned for Phase 3.",
      data: null,
    });
  } catch (error) {
    console.error("[spots.deleteSpot] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function confirmSpotActive(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Confirm spot active endpoint is planned for Phase 3.",
      data: null,
    });
  } catch (error) {
    console.error("[spots.confirmSpotActive] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

module.exports = {
  listNearbySpots,
  getSpotById,
  createSpot,
  updateSpot,
  deleteSpot,
  confirmSpotActive,
};
