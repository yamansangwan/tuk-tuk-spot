const test = require("node:test");
const assert = require("node:assert/strict");
const {
  searchAddressSuggestions,
} = require("../src/services/photon.service");
const { env } = require("../src/config/env");

test("searchAddressSuggestions requests and filters Indian Photon results", async () => {
  const originalFetch = global.fetch;
  const query = `unique sector query ${Date.now()}`;
  let requestCount = 0;

  global.fetch = async (input) => {
    requestCount += 1;
    const url = new URL(input);
    assert.equal(url.searchParams.get("q"), query);
    assert.equal(url.searchParams.get("limit"), "8");
    assert.equal(url.origin, env.photonApiUrl);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        features: [
          {
            geometry: { coordinates: [77.04, 28.44] },
            properties: {
              name: "Sector 37C",
              city: "Gurugram",
              state: "Haryana",
              country: "India",
              countrycode: "IN",
            },
          },
          {
            geometry: { coordinates: [-0.12, 51.5] },
            properties: {
              name: "London",
              country: "United Kingdom",
              countrycode: "GB",
            },
          },
        ],
      }),
    };
  };

  try {
    const firstResults = await searchAddressSuggestions(query);
    const cachedResults = await searchAddressSuggestions(query);
    assert.deepEqual(firstResults, [
      {
        lat: 28.44,
        lng: 77.04,
        displayName: "Sector 37C, Gurugram, Haryana, India",
        scope: "radius",
        city: "Gurugram",
      },
    ]);
    assert.deepEqual(cachedResults, firstResults);
    assert.equal(requestCount, 1);
  } finally {
    global.fetch = originalFetch;
  }
});

test("city suggestion bounds normalize Photon extents with reversed latitudes", async () => {
  const originalFetch = global.fetch;
  const query = `city extent query ${Date.now()}`;
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      features: [{
        geometry: { coordinates: [72.8692035, 19.054999] },
        properties: {
          name: "Mumbai",
          state: "Maharashtra",
          country: "India",
          countrycode: "IN",
          type: "city",
          extent: [72.7760124, 19.2694771, 72.9817485, 18.8921596],
        },
      }],
    }),
  });

  try {
    const [suggestion] = await searchAddressSuggestions(query);
    assert.equal(suggestion.scope, "city");
    assert.deepEqual(suggestion.bounds, {
      south: 18.8921596,
      north: 19.2694771,
      west: 72.7760124,
      east: 72.9817485,
    });
  } finally {
    global.fetch = originalFetch;
  }
});
