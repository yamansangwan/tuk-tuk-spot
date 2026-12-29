const test = require("node:test");
const assert = require("node:assert/strict");
const { searchAddress } = require("../src/services/nominatim.service");
const { env } = require("../src/config/env");

test("searchAddress uses the India-only Nominatim query and caches results", async () => {
  const originalFetch = global.fetch;
  const address = `test address ${Date.now()}`;
  let requestCount = 0;

  global.fetch = async (input, options) => {
    requestCount += 1;
    const url = new URL(input);
    assert.equal(url.searchParams.get("countrycodes"), "in");
    assert.equal(url.searchParams.get("format"), "jsonv2");
    assert.equal(url.searchParams.get("q"), address);
    assert.equal(options.headers["User-Agent"], env.osmUserAgent);
    return {
      ok: true,
      status: 200,
      json: async () => [
        {
          lat: "26.8467",
          lon: "80.9467",
          display_name: "Test address, Lucknow, India",
        },
      ],
    };
  };

  try {
    const firstResult = await searchAddress(address);
    const cachedResult = await searchAddress(address);
    assert.deepEqual(firstResult, {
      lat: 26.8467,
      lng: 80.9467,
      displayName: "Test address, Lucknow, India",
      scope: "radius",
    });
    assert.deepEqual(cachedResult, firstResult);
    assert.equal(requestCount, 1);
  } finally {
    global.fetch = originalFetch;
  }
});

test("searchAddress preserves city search bounds for city-wide spot lookup", async () => {
  const originalFetch = global.fetch;
  const address = `test city ${Date.now()}`;
  global.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => [{
      lat: "26.8381",
      lon: "80.9346",
      display_name: "Lucknow, Uttar Pradesh, India",
      name: "Lucknow",
      class: "place",
      type: "city",
      boundingbox: ["26.6781", "26.9981", "80.7746", "81.0946"],
    }],
  });

  try {
    const result = await searchAddress(address);
    assert.equal(result.scope, "city");
    assert.equal(result.city, "Lucknow");
    assert.deepEqual(result.bounds, {
      south: 26.6781,
      north: 26.9981,
      west: 80.7746,
      east: 81.0946,
    });
  } finally {
    global.fetch = originalFetch;
  }
});
