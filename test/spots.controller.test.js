const test = require("node:test");
const assert = require("node:assert/strict");
const Spot = require("../src/models/spot.model");
const {
  listAddressSuggestions,
  reverseGeocodeCurrentLocation,
  searchNearbySpots,
} = require("../src/controllers/spots.controller");
const { DEMO_SPOTS } = require("../src/data/demoSpots");
const { distanceInKm } = require("../src/utils/geo");

function createResponse() {
  return {
    body: null,
    json(payload) {
      this.body = payload;
      return payload;
    },
  };
}

function fakeSpotDocument(spot, index) {
  return {
    _id: `demo-${index}`,
    name: spot.name,
    address: spot.address,
    city: spot.city,
    state: spot.state,
    category: spot.category,
    description: spot.description,
    geo: { type: "Point", coordinates: spot.coordinates },
    isDemo: true,
  };
}

function installSpotFindStub() {
  const originalFind = Spot.find;
  const filters = [];
  Spot.find = (filter) => {
    filters.push(filter);
    const query = {
      maxTimeMS() {
        return this;
      },
      async lean() {
        if (filter.geo?.$geoWithin) {
          const ring = filter.geo.$geoWithin.$geometry.coordinates[0];
          const west = ring[0][0];
          const south = ring[0][1];
          const east = ring[2][0];
          const north = ring[2][1];
          return DEMO_SPOTS.filter(
            ({ coordinates }) =>
              coordinates[0] >= west &&
              coordinates[0] <= east &&
              coordinates[1] >= south &&
              coordinates[1] <= north
          ).map(fakeSpotDocument);
        }

        const point = filter.geo?.$nearSphere?.$geometry?.coordinates;
        if (!point) return [];
        return DEMO_SPOTS.filter(
          ({ coordinates }) =>
            distanceInKm(point[1], point[0], coordinates[1], coordinates[0]) <= 5
        ).map(fakeSpotDocument);
      },
    };
    return query;
  };
  return {
    filters,
    restore() {
      Spot.find = originalFind;
    },
  };
}

test("POST suggestions provides verified Sector 37C demo coordinates", async () => {
  const response = createResponse();
  await listAddressSuggestions(
    { method: "POST", body: { q: "Sector 37C, Gurugram" } },
    response
  );

  assert.equal(response.body.success, true);
  assert.equal(response.body.data.suggestions[0].lat, 28.449);
  assert.equal(response.body.data.suggestions[0].lng, 76.988);
});

test("searchNearbySpots queries MongoDB within the 3/5 km bands", async () => {
  const stub = installSpotFindStub();
  const response = createResponse();
  try {
    await searchNearbySpots(
      { method: "POST", body: { address: "Sector 37C, Gurugram" } },
      response
    );

    assert.equal(stub.filters[0].status, "active");
    assert.equal(stub.filters[0].geo.$nearSphere.$maxDistance, 5000);
    assert.equal(response.body.data.source, "mongodb");
    assert.equal(
      response.body.data.spots.filter((spot) => spot.address.includes("Sector 37C")).length,
      3
    );
    assert.equal(
      response.body.data.spots.length,
      response.body.data.nearby.length + response.body.data.farther.length
    );
  } finally {
    stub.restore();
  }
});

test("full-address search geocodes when suggestions are unavailable", async () => {
  const originalFetch = global.fetch;
  const stub = installSpotFindStub();
  const response = createResponse();
  const address = `unlisted full address ${Date.now()}`;
  let lookupCount = 0;
  global.fetch = async (input) => {
    lookupCount += 1;
    assert.equal(new URL(input).searchParams.get("q"), address);
    return {
      ok: true,
      status: 200,
      json: async () => [{
        lat: "28.449",
        lon: "76.988",
        display_name: "Sector 37C, Gurugram, India",
        address: { city: "Gurugram" },
      }],
    };
  };
  try {
    await searchNearbySpots(
      { method: "POST", body: { address } },
      response
    );

    assert.equal(lookupCount, 1);
    assert.equal(response.body.data.location.displayName, "Sector 37C, Gurugram, India");
    assert.equal(response.body.data.spots.length, 7);
  } finally {
    global.fetch = originalFetch;
    stub.restore();
  }
});

test("city suggestion without bounds resolves city bounds on explicit search", async () => {
  const originalFetch = global.fetch;
  const stub = installSpotFindStub();
  const response = createResponse();
  const label = `Mumbai, Maharashtra, India ${Date.now()}`;
  global.fetch = async (input) => {
    assert.equal(new URL(input).searchParams.get("q"), label);
    return {
      ok: true,
      status: 200,
      json: async () => [{
        lat: "19.054999",
        lon: "72.8692035",
        display_name: "Mumbai, Maharashtra, India",
        name: "Mumbai",
        class: "place",
        type: "city",
        boundingbox: ["18.8921596", "19.2694771", "72.7760124", "72.9817485"],
      }],
    };
  };
  try {
    await searchNearbySpots(
      {
        method: "POST",
        body: {
          lat: 19.054999,
          lng: 72.8692035,
          label,
          scope: "city",
        },
      },
      response
    );

    assert.equal(response.body.data.scope, "city");
    assert.equal(response.body.data.spots.length, 0);
    assert.deepEqual(response.body.data.location.bounds, {
      south: 18.8921596,
      north: 19.2694771,
      west: 72.7760124,
      east: 72.9817485,
    });
  } finally {
    global.fetch = originalFetch;
    stub.restore();
  }
});

test("city search uses map bounds and returns all Lucknow demo neighbourhoods", async () => {
  const stub = installSpotFindStub();
  const response = createResponse();
  try {
    await searchNearbySpots(
      { method: "POST", body: { address: "Lucknow" } },
      response
    );

    assert.equal(response.body.data.scope, "city");
    assert.ok(stub.filters[0].geo.$geoWithin.$geometry);
    assert.equal(response.body.data.spots.length, 11);
    assert.equal(
      new Set(response.body.data.spots.map((spot) => spot.address)).size,
      11
    );
  } finally {
    stub.restore();
  }
});

test("a location with no spots returns a successful empty result", async () => {
  const stub = installSpotFindStub();
  const response = createResponse();
  try {
    await searchNearbySpots(
      { method: "POST", body: { lat: 19.076, lng: 72.8777 } },
      response
    );

    assert.equal(response.body.success, true);
    assert.equal(response.body.data.spots.length, 0);
    assert.match(response.body.message, /No spots found/);
  } finally {
    stub.restore();
  }
});

test("reverse geocoding returns a readable name for a valid current location", async () => {
  const originalFetch = global.fetch;
  const response = createResponse();
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      features: [{
        geometry: { coordinates: [77.0322, 28.4651] },
        properties: {
          name: "Gurugram Bus Stand",
          city: "Gurugram",
          state: "Haryana",
          country: "India",
        },
      }],
    }),
  });
  try {
    await reverseGeocodeCurrentLocation(
      { method: "POST", body: { lat: 28.4651, lng: 77.0322 } },
      response
    );
    assert.equal(
      response.body.data.location.displayName,
      "Gurugram Bus Stand, Gurugram, Haryana, India"
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("search rejects invalid coordinates and city bounds", async () => {
  const response = createResponse();
  await assert.rejects(
    searchNearbySpots(
      { method: "POST", body: { lat: 51.5, lng: -0.12 } },
      response
    ),
    { statusCode: 400 }
  );
  await assert.rejects(
    searchNearbySpots(
      { method: "POST", body: { lat: 26.8, lng: 80.9, scope: "city" } },
      response
    ),
    { statusCode: 400 }
  );
});
