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

function distanceInKm(lat1, lng1, lat2, lng2) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(lat2 - lat1);
  const longitudeDelta = radians(lng2 - lng1);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(lat1)) *
      Math.cos(radians(lat2)) *
      Math.sin(longitudeDelta / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function classifySearchRadius(distanceKm) {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return null;
  if (distanceKm <= 3) return "nearby";
  if (distanceKm <= 5) return "farther";
  return null;
}

module.exports = {
  toGeoJsonPoint,
  fromGeoJsonPoint,
  distanceInKm,
  classifySearchRadius,
};
