const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

test("POST /api/spots/suggestions is mounted and returns its API response", async () => {
  const originalFetch = global.fetch;
  const upstreamFetch = async () => ({
    ok: true,
    json: async () => ({
      features: [{
        geometry: { coordinates: [80.9346, 26.8381] },
        properties: {
          name: "Lucknow",
          city: "Lucknow",
          state: "Uttar Pradesh",
          country: "India",
          countrycode: "IN",
          type: "city",
          extent: [80.7746, 26.6781, 81.0946, 26.9981],
        },
      }],
    }),
  });
  global.fetch = upstreamFetch;

  const server = createApp().listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address();
    const response = await originalFetch(
      `http://127.0.0.1:${port}/api/spots/suggestions`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: `Lucknow route test ${Date.now()}` }),
      }
    );
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.success, true);
    assert.equal(payload.data.suggestions[0].scope, "city");
    assert.deepEqual(payload.data.suggestions[0].bounds, {
      south: 26.6781,
      north: 26.9981,
      west: 80.7746001,
      east: 81.0946001,
    });
  } finally {
    global.fetch = originalFetch;
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});
