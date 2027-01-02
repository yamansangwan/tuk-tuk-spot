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

 test("contribution is pending until admin approval; guests cannot submit and contributors cannot moderate", async () => {
  const mongoose = require("mongoose");
  const jwt = require("jsonwebtoken");
  const { env } = require("../src/config/env");
  const User = require("../src/models/user.model");
  const Spot = require("../src/models/spot.model");
  const contributor = { _id: new mongoose.Types.ObjectId(), role: "contributor", name: "Rider", tokenVersion: 0 };
  const admin = { _id: new mongoose.Types.ObjectId(), role: "admin", name: "Admin", tokenVersion: 0 };
  const originals = { findUser: User.findById, create: Spot.create, find: Spot.find, update: Spot.findOneAndUpdate };
  let spot;
  User.findById = id => ({ select: async () => [contributor, admin].find(u => String(u._id) === id) });
  Spot.create = async data => (spot = new Spot(data));
  Spot.find = filter => ({ maxTimeMS() { return this; }, lean: async () => spot && spot.status === filter.status ? [spot] : [] });
  Spot.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter.status, "pending");
    if (!spot || spot.status !== filter.status) return null;
    Object.assign(spot, update.$set); return spot;
  };
  const cookie = user => `token=${jwt.sign({ type: "access", version: 0 }, env.jwtAccessSecret, { subject: String(user._id), issuer: "tuk-tuk-spot", audience: "tuk-tuk-spot", expiresIn: "15m" })}`;
  const server = createApp().listen(0);
  try {
    await new Promise(resolve => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const request = (path, method, body, user) => fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(user ? { Cookie: cookie(user) } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const input = { name: "Test stand", address: "Market", city: "Gurugram", state: "Haryana", lat: 28.46, lng: 77.02, status: "active", createdBy: String(admin._id) };
    assert.equal((await request("/spots", "POST", input)).status, 401);
    assert.equal((await request("/spots", "POST", { ...input, lat: 0 }, contributor)).status, 400);
    const created = await request("/spots", "POST", input, contributor);
    assert.equal(created.status, 201);
    assert.equal((await created.json()).data.status, "pending");
    assert.equal(String(spot.createdBy), String(contributor._id));
    assert.deepEqual(await (await request("/spots", "GET")).json(), []);
    const path = `/admin/spots/${spot.id}`;
    assert.equal((await request(path, "PATCH", { status: "active" }, contributor)).status, 403);
    assert.equal((await request(path, "PATCH", { status: "active" }, admin)).status, 200);
    assert.equal((await (await request("/spots", "GET")).json()).length, 1);
    assert.equal((await request(path, "PATCH", { status: "rejected" }, admin)).status, 409);
  } finally {
    await new Promise(resolve => server.close(resolve));
    User.findById = originals.findUser; Spot.create = originals.create; Spot.find = originals.find; Spot.findOneAndUpdate = originals.update;
  }
});
