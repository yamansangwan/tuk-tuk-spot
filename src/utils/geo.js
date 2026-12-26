// Single helper for coordinate conversion.
// Leaflet (frontend) uses: [latitude, longitude]
// MongoDB GeoJSON uses:    [longitude, latitude]

function toGeoJsonPoint(lat, lng) {
  return {
    type: "Point",
    coordinates: [Number(lng), Number(lat)],
  };
}

function fromGeoJsonPoint(point) {
  if (!point || !Array.isArray(point.coordinates) || point.coordinates.length !== 2) {
    return null;
  }
  const [lng, lat] = point.coordinates;
  return { lat, lng };
}

module.exports = {
  toGeoJsonPoint,
  fromGeoJsonPoint,
};
