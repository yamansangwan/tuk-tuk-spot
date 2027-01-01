// Phase 3: Auto/Tuk-Tuk Spots CRUD, 2dsphere geo search, and "Confirm Active"
// Phase 4: Cloudinary photo upload integration

const { ApiError } = require("../utils/ApiError");
const { distanceInKm, classifySearchRadius } = require("../utils/geo");
const { searchAddress } = require("../services/nominatim.service");
const {
  reverseGeocode,
  searchAddressSuggestions,
} = require("../services/photon.service");
const Spot = require("../models/spot.model");
const { DEMO_SEARCH_LOCATIONS } = require("../data/demoSpots");

const INDIA_BOUNDS = {
  minLat: 6.5,
  maxLat: 37.5,
  minLng: 68,
  maxLng: 97.5,
};

function normalizeBounds(bounds) {
  if (!bounds || typeof bounds !== "object") return null;
  const normalized = {
    south: Number(bounds.south),
    north: Number(bounds.north),
    west: Number(bounds.west),
    east: Number(bounds.east),
  };
  if (
    !Object.values(normalized).every(Number.isFinite) ||
    normalized.south >= normalized.north ||
    normalized.west >= normalized.east ||
    normalized.north - normalized.south > 5 ||
    normalized.east - normalized.west > 5 ||
    normalized.south < INDIA_BOUNDS.minLat ||
    normalized.north > INDIA_BOUNDS.maxLat ||
    normalized.west < INDIA_BOUNDS.minLng ||
    normalized.east > INDIA_BOUNDS.maxLng
  ) {
    return null;
  }
  return normalized;
}

function normalizeSearchText(value) {
  return value
    .toLocaleLowerCase("en-IN")
    .replace(/[,\s]+/g, " ")
    .trim();
}

function isValidIndiaPoint(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  );
}

function getSearchInput(req) {
  const input = req.method === "POST" ? req.body : req.query;
  return input && typeof input === "object" && !Array.isArray(input)
    ? input
    : {};
}

function findDemoSearchLocation(address) {
  const normalizedAddress = normalizeSearchText(address);
  return DEMO_SEARCH_LOCATIONS.find((location) =>
    location.aliases.some((alias) => {
      const normalizedAlias = normalizeSearchText(alias);
      return (
        normalizedAddress === normalizedAlias ||
        normalizedAddress.startsWith(`${normalizedAlias} `)
      );
    })
  );
}

function serializeSpot(spot, distanceKm) {
  const coordinates = spot.geo?.coordinates || [];
  const serialized = {
    id: String(spot._id || spot.id),
    name: spot.name,
    address: spot.address,
    city: spot.city,
    state: spot.state,
    category: spot.category,
    description: spot.description,
    isDemo: Boolean(spot.isDemo),
    lat: Number(coordinates[1]),
    lng: Number(coordinates[0]),
  };

  if (Number.isFinite(distanceKm)) {
    serialized.distanceKm = Number(distanceKm.toFixed(2));
    serialized.radiusBand = classifySearchRadius(distanceKm);
  }
  return serialized;
}

function boundsPolygon(bounds) {
  return {
    type: "Polygon",
    coordinates: [[
      [bounds.west, bounds.south],
      [bounds.east, bounds.south],
      [bounds.east, bounds.north],
      [bounds.west, bounds.north],
      [bounds.west, bounds.south],
    ]],
  };
}

async function findActiveSpots(filter) {
  let query = Spot.find({ ...filter, status: "active" });
  if (typeof query.maxTimeMS === "function") query = query.maxTimeMS(5000);
  if (typeof query.lean === "function") query = query.lean();
  return query;
}

async function listNearbySpots(_req, res) {
  const spots = await findActiveSpots({});
  return res.json(spots.map((spot) => serializeSpot(spot)));
}

async function listAddressSuggestions(req, res) {
  const searchInput = getSearchInput(req);
  const query =
    typeof searchInput.q === "string" ? searchInput.q.trim() : "";
  if (query.length < 3 || query.length > 200) {
    throw new ApiError(400, "Provide at least 3 and at most 200 characters.");
  }

  const normalizedQuery = normalizeSearchText(query);
  const localSuggestions = DEMO_SEARCH_LOCATIONS.filter((location) =>
    location.aliases.some(
      (alias) => {
        const normalizedAlias = normalizeSearchText(alias);
        return (
          normalizedAlias.startsWith(normalizedQuery) ||
          normalizedQuery.startsWith(`${normalizedAlias} `)
        );
      }
    )
  ).map((location) => ({
    displayName: location.displayName,
    lat: location.lat,
    lng: location.lng,
    scope: location.scope || "radius",
    ...(location.bounds ? { bounds: location.bounds } : {}),
    ...(location.city ? { city: location.city } : {}),
  }));

  const suggestions =
    localSuggestions.length > 0
      ? localSuggestions.slice(0, 5)
      : await searchAddressSuggestions(query);

  return res.json({
    success: true,
    data: { suggestions },
  });
}

async function reverseGeocodeCurrentLocation(req, res) {
  const searchInput = getSearchInput(req);
  const lat = Number(searchInput.lat);
  const lng = Number(searchInput.lng);
  if (!isValidIndiaPoint(lat, lng)) {
    throw new ApiError(400, "Provide valid coordinates within India.");
  }

  const location = await reverseGeocode(lat, lng);
  if (!location) {
    throw new ApiError(404, "No readable place name was found at this location.");
  }
  return res.json({
    success: true,
    data: { location },
  });
}

async function searchNearbySpots(req, res) {
  const searchInput = getSearchInput(req);
  const address =
    typeof searchInput.address === "string"
      ? searchInput.address.trim()
      : "";
  const hasLatitude = searchInput.lat !== undefined;
  const hasLongitude = searchInput.lng !== undefined;
  let location;
  let queryText;

  if (hasLatitude || hasLongitude) {
    if (!hasLatitude || !hasLongitude) {
      throw new ApiError(400, "Provide both latitude and longitude.");
    }

    const lat = Number(searchInput.lat);
    const lng = Number(searchInput.lng);
    if (!isValidIndiaPoint(lat, lng)) {
      throw new ApiError(400, "The selected location must be within India.");
    }

    const label =
      typeof searchInput.label === "string"
        ? searchInput.label.trim()
        : "";
    const scope = searchInput.scope === "city" ? "city" : "radius";
    let bounds = scope === "city" ? normalizeBounds(searchInput.bounds) : null;
    if (scope === "city" && !bounds && !label) {
      throw new ApiError(400, "City searches require valid map bounds or a city label.");
    }
    if (scope === "city" && !bounds && label) {
      const geocodedCity = await searchAddress(label);
      if (geocodedCity?.scope === "city") {
        bounds = normalizeBounds(geocodedCity.bounds);
      }
    }
    if (scope === "city" && !bounds) {
      throw new ApiError(502, "Could not resolve valid city map bounds.");
    }
    location = {
      lat,
      lng,
      displayName: label.slice(0, 200) || "Selected location",
      scope,
      bounds,
      city:
        typeof searchInput.city === "string"
          ? searchInput.city.trim().slice(0, 80)
          : undefined,
      origin: searchInput.origin === "current" ? "current" : "search",
    };
    queryText = location.displayName;
  } else {
    if (!address || address.length > 200) {
      throw new ApiError(400, "Provide an address up to 200 characters long.");
    }

    const demoLocation = findDemoSearchLocation(address);
    location = demoLocation
      ? {
          lat: demoLocation.lat,
          lng: demoLocation.lng,
          displayName: demoLocation.displayName,
          scope: demoLocation.scope || "radius",
          bounds: demoLocation.bounds,
          city: demoLocation.city,
          origin: "search",
        }
      : await searchAddress(address);
    if (!location) {
      throw new ApiError(404, "No matching address was found in India.");
    }
    queryText = address;
  }

  const scope = location.scope === "city" ? "city" : "radius";
  const bounds = scope === "city" ? normalizeBounds(location.bounds) : null;
  if (scope === "city" && !bounds) {
    throw new ApiError(502, "The location provider returned invalid city bounds.");
  }

  const filter =
    scope === "city"
      ? { geo: { $geoWithin: { $geometry: boundsPolygon(bounds) } } }
      : {
          geo: {
            $nearSphere: {
              $geometry: {
                type: "Point",
                coordinates: [location.lng, location.lat],
              },
              $maxDistance: 5000,
            },
          },
        };
  const matchingSpots = await findActiveSpots(filter);
  const spots = matchingSpots.map((spot) => {
    const distance = distanceInKm(
      location.lat,
      location.lng,
      Number(spot.geo.coordinates[1]),
      Number(spot.geo.coordinates[0])
    );
    return serializeSpot(spot, distance);
  });
  const nearby = scope === "radius"
    ? spots.filter((spot) => spot.radiusBand === "nearby")
    : [];
  const farther = scope === "radius"
    ? spots.filter((spot) => spot.radiusBand === "farther")
    : [];

  return res.json({
    success: true,
    message:
      spots.length > 0
        ? `${spots.length} spot${spots.length === 1 ? "" : "s"} found.`
        : "No spots found in the selected area.",
    data: {
      query: queryText,
      location,
      scope,
      spots,
      radiusKm: { nearby: 3, farther: 5 },
      nearby,
      farther,
      source: "mongodb",
    },
  });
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

async function createSpot(req, res) {
  try {
    const { name, address, city, state, category, description } = req.body;
    
    // Validate required fields
    if (!name || !address || !city || !state) {
      throw new ApiError(400, "Provide name, address, city, and state.");
    }
    
    // Build geo coordinates from body if provided, otherwise throw
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);
    if (!lat || !lng || lat < 6.5 || lat > 37.5 || lng < 68 || lng > 97.5) {
      throw new ApiError(400, "Provide valid coordinates within India.");
    }
    
    const geo = {
      type: "Point",
      coordinates: [lng, lat], // GeoJSON: [lng, lat]
    };
    
    const spotData = {
      name,
      address,
      city,
      state,
      category: category || "auto-rickshaw",
      description: description || "",
      geo,
      status: "pending", // New spots start as pending, admin confirms later
      isDemo: false,
      createdBy: req.user.id, // Associate with logged-in user
    };
    
    const spot = await Spot.create(spotData);
    return res.json({
      success: true,
      message: "Auto spot created successfully. It will appear on the map after admin verification.",
      data: serializeSpot(spot),
    });
  } catch (error) {
    console.error("[spots.createSpot] Error:", error.message);
    if (error instanceof ApiError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        data: null,
      });
    }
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
  listAddressSuggestions,
  reverseGeocodeCurrentLocation,
  searchNearbySpots,
  getSpotById,
  createSpot,
  updateSpot,
  deleteSpot,
  confirmSpotActive,
};
