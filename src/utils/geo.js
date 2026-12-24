/**
 * Single source of truth for coordinate conversion.
 *
 * IMPORTANT:
 * - Leaflet (frontend maps) uses: [latitude, longitude]
 * - MongoDB GeoJSON (2dsphere) uses: [longitude, latitude]
 *
 * Always use these helpers so pins never land in the wrong place!
 */

export function toGeoJsonPoint(lat, lng) {
  return {
    type: "Point",
    coordinates: [Number(lng), Number(lat)],
  };
}

export function fromGeoJsonPoint(point) {
  if (!point || !Array.isArray(point.coordinates) || point.coordinates.length !== 2) {
    return null;
  }
  const [lng, lat] = point.coordinates;
  return { lat, lng };
}
