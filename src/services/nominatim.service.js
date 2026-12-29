const { env } = require("../config/env");
const { ApiError } = require("../utils/ApiError");

const CACHE_DURATION_MS = 24 * 60 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 1100;
const MAX_CACHE_ENTRIES = 300;
const REQUEST_TIMEOUT_MS = 7000;
const cache = new Map();
const inFlightSearches = new Map();
let requestQueue = Promise.resolve();
let lastRequestAt = 0;

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchNominatim(url) {
  const request = requestQueue.then(async () => {
    const delay = MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt);
    if (delay > 0) await wait(delay);
    lastRequestAt = Date.now();

    let response;
    try {
      response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": env.osmUserAgent,
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      const message =
        error.name === "TimeoutError" || error.name === "AbortError"
          ? "Address lookup timed out. Please try again."
          : "Address lookup is temporarily unavailable.";
      throw new ApiError(503, message);
    }

    if (response.status === 429 || response.status >= 500) {
      throw new ApiError(503, "Address lookup is temporarily unavailable.");
    }
    if (response.status === 403) {
      throw new ApiError(
        503,
        "Address lookup was rejected. Configure an identifying OSM_USER_AGENT."
      );
    }
    if (!response.ok) {
      throw new ApiError(502, "Address lookup failed.");
    }

    let results;
    try {
      results = await response.json();
    } catch {
      throw new ApiError(502, "Address lookup returned an invalid response.");
    }
    if (!Array.isArray(results)) {
      throw new ApiError(502, "Address lookup returned an invalid response.");
    }
    return results;
  });

  requestQueue = request.then(
    () => undefined,
    () => undefined
  );
  return request;
}

async function searchAddress(address) {
  const normalizedAddress = address.trim().replace(/\s+/g, " ");
  const cacheKey = normalizedAddress.toLocaleLowerCase("en-IN");
  const cachedResult = cache.get(cacheKey);
  if (cachedResult && cachedResult.expiresAt > Date.now()) {
    return cachedResult.location;
  }
  if (inFlightSearches.has(cacheKey)) {
    return inFlightSearches.get(cacheKey);
  }

  const url = new URL(
    "search",
    `${env.nominatimApiUrl.replace(/\/+$/, "")}/`
  );
  url.search = new URLSearchParams({
    format: "jsonv2",
    limit: "1",
    countrycodes: "in",
    addressdetails: "1",
    q: normalizedAddress,
  });

  const search = fetchNominatim(url)
    .then((results) => {
      const result = results[0];
      let location = null;
      if (result) {
        const lat = Number(result.lat);
        const lng = Number(result.lon);
        const [south, north, west, east] = (result.boundingbox || []).map(Number);
        const bounds =
          [south, north, west, east].every(Number.isFinite) &&
          south < north &&
          west < east
            ? { south, north, west, east }
            : null;
        const isCity =
          result.class === "place" &&
          ["city", "town", "village", "municipality"].includes(result.type);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= 6.5 &&
          lat <= 37.5 &&
          lng >= 68 &&
          lng <= 97.5
        ) {
          const city =
            result.address?.city ||
            result.address?.town ||
            result.address?.municipality ||
            (isCity ? result.name : undefined);
          location = {
            lat,
            lng,
            displayName: result.display_name || normalizedAddress,
            scope: isCity && bounds ? "city" : "radius",
          };
          if (city) location.city = city;
          if (isCity && bounds) location.bounds = bounds;
        }
      }

      cache.set(cacheKey, {
        location,
        expiresAt: Date.now() + CACHE_DURATION_MS,
      });
      if (cache.size > MAX_CACHE_ENTRIES) {
        cache.delete(cache.keys().next().value);
      }
      return location;
    })
    .finally(() => {
      inFlightSearches.delete(cacheKey);
    });

  inFlightSearches.set(cacheKey, search);
  return search;
}

module.exports = {
  searchAddress,
};
