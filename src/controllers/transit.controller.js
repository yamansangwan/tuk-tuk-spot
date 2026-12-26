// Phase 5: Free OpenStreetMap backend proxies (cached in MongoDB with TTL)
// - Overpass API: nearby bus stops & transit hubs
// - Nominatim API: place / neighborhood search

async function getNearbyTransitStops(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Nearby bus stops proxy is planned for Phase 5.",
      data: null,
    });
  } catch (error) {
    console.error("[transit.getNearbyTransitStops] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

async function searchLocation(_req, res) {
  try {
    return res.status(501).json({
      success: false,
      message: "Area search (Nominatim proxy) is planned for Phase 5.",
      data: null,
    });
  } catch (error) {
    console.error("[transit.searchLocation] Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      data: null,
    });
  }
}

module.exports = {
  getNearbyTransitStops,
  searchLocation,
};
