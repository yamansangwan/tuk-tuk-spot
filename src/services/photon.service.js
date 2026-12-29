const { env } = require("../config/env");
const { ApiError } = require("../utils/ApiError");

const INDIA_BOUNDS = {
  minLat: 6.5,
  maxLat: 37.5,
  minLng: 68,
  maxLng: 97.5,
};
const CACHE_DURATION_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 4500;
const MAX_CACHE_ENTRIES = 200;
const cache = new Map();
const inFlightSearches = new Map();

function isInIndia(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  );
}

function formatDisplayName(properties) {
  return [
    properties.name,
    properties.street,
    properties.district,
    properties.city,
    properties.state,
    properties.country,
  ]
    .filter((part, index, parts) => part && parts.indexOf(part) === index)
    .join(", ");
}

function boundsFromExtent(extent) {
  if (!Array.isArray(extent) || extent.length !== 4) return undefined;
  const [west, firstLatitude, east, secondLatitude] = extent.map(Number);
  const south = Math.min(firstLatitude, secondLatitude);
  const north = Math.max(firstLatitude, secondLatitude);
  if (
    ![west, south, east, north].every(Number.isFinite) ||
    west >= east ||
    south >= north
  ) {
    return undefined;
  }
  return { south, north, west, east };
}

function isCityType(type) {
  return ["city", "town", "village", "municipality"].includes(
    String(type || "").toLowerCase()
  );
}

async function fetchSuggestions(query) {
  const url = new URL("api/", `${env.photonApiUrl.replace(/\/+$/, "")}/`);
  url.search = new URLSearchParams({
    q: query,
    limit: "8",
    lang: "en",
    lat: "22",
    lon: "82",
  });

  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const message =
      error.name === "TimeoutError" || error.name === "AbortError"
        ? "Address suggestions timed out. You can still search the full address."
        : "Address suggestions are temporarily unavailable.";
    throw new ApiError(503, message);
  }

  if (!response.ok) {
    throw new ApiError(503, "Address suggestions are temporarily unavailable.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(502, "Address suggestions returned an invalid response.");
  }
  if (!Array.isArray(payload.features)) {
    throw new ApiError(502, "Address suggestions returned an invalid response.");
  }

  return payload.features
    .map((feature) => {
      const [lng, lat] = feature.geometry?.coordinates || [];
      const properties = feature.properties || {};
      const bounds = boundsFromExtent(properties.extent);
      const scope =
        isCityType(properties.type) ? "city" : "radius";
      const suggestion = {
        lat: Number(lat),
        lng: Number(lng),
        displayName: formatDisplayName(properties),
        countryCode: properties.countrycode,
        scope,
      };
      const city = properties.city || properties.name;
      if (city) suggestion.city = city;
      if (bounds) suggestion.bounds = bounds;
      return suggestion;
    })
    .filter(
      (suggestion) =>
        isInIndia(suggestion.lat, suggestion.lng) &&
        String(suggestion.countryCode || "").toLowerCase() === "in" &&
        suggestion.displayName
    )
    .slice(0, 5)
    .map(({ countryCode: _countryCode, ...suggestion }) => suggestion);
}

async function searchAddressSuggestions(query) {
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  if (normalizedQuery.length < 3) return [];

  const cacheKey = normalizedQuery.toLocaleLowerCase("en-IN");
  const cachedResult = cache.get(cacheKey);
  if (cachedResult && cachedResult.expiresAt > Date.now()) {
    return cachedResult.suggestions;
  }
  if (inFlightSearches.has(cacheKey)) {
    return inFlightSearches.get(cacheKey);
  }

  const search = fetchSuggestions(normalizedQuery)
    .then((suggestions) => {
      cache.set(cacheKey, {
        suggestions,
        expiresAt: Date.now() + CACHE_DURATION_MS,
      });
      if (cache.size > MAX_CACHE_ENTRIES) {
        cache.delete(cache.keys().next().value);
      }
      return suggestions;
    })
    .finally(() => {
      inFlightSearches.delete(cacheKey);
    });

  inFlightSearches.set(cacheKey, search);
  return search;
}

async function reverseGeocode(lat, lng) {
  if (!isInIndia(lat, lng)) {
    throw new ApiError(400, "The selected location must be within India.");
  }

  const url = new URL(
    "reverse",
    `${env.photonApiUrl.replace(/\/+$/, "")}/`
  );
  url.search = new URLSearchParams({
    lon: String(lng),
    lat: String(lat),
    lang: "en",
  });

  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const message =
      error.name === "TimeoutError" || error.name === "AbortError"
        ? "Location name lookup timed out."
        : "Location name lookup is temporarily unavailable.";
    throw new ApiError(503, message);
  }

  if (!response.ok) {
    throw new ApiError(503, "Location name lookup is temporarily unavailable.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(502, "Location name lookup returned an invalid response.");
  }
  if (!Array.isArray(payload.features)) {
    throw new ApiError(502, "Location name lookup returned an invalid response.");
  }

  const feature = payload.features[0];
  const displayName = feature && formatDisplayName(feature.properties || {});
  if (!displayName) return null;

  return {
    lat,
    lng,
    displayName,
  };
}

module.exports = {
  searchAddressSuggestions,
  reverseGeocode,
};
