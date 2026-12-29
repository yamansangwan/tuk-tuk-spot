const test = require("node:test");
const assert = require("node:assert/strict");
const Spot = require("../src/models/spot.model");
const { DEMO_SPOTS } = require("../src/data/demoSpots");
const { buildSeedOperations } = require("../scripts/seedDemoSpots");

test("demo spots are stable, geographically distributed seed records", () => {
  assert.equal(DEMO_SPOTS.length, 21);
  assert.equal(new Set(DEMO_SPOTS.map((spot) => spot.seedKey)).size, 21);
  assert.equal(
    DEMO_SPOTS.filter((spot) => spot.address.includes("Sector 37C")).length,
    3
  );
  assert.equal(new Set(DEMO_SPOTS.map(({ coordinates }) => coordinates.join(","))).size, 21);
  assert.ok(DEMO_SPOTS.every((spot) => spot.description.includes("not a verified stand")));
  assert.equal(DEMO_SPOTS.filter((spot) => spot.city === "Lucknow").length, 11);
  assert.equal(DEMO_SPOTS.filter((spot) => spot.city === "Gurugram").length, 10);
});

test("seeding uses a stable upsert key so repeated runs do not duplicate records", () => {
  const operations = buildSeedOperations();

  assert.equal(operations.length, DEMO_SPOTS.length);
  assert.ok(
    operations.every(
      ({ updateOne }) =>
        updateOne.upsert === true &&
        typeof updateOne.filter.seedKey === "string" &&
        updateOne.update.$set.isDemo === true
    )
  );
  assert.ok(
    Spot.schema.indexes().some(([index, options]) => index.seedKey === 1 && options.unique && options.sparse)
  );
  assert.ok(Spot.schema.indexes().some(([index]) => index.geo === "2dsphere"));
});
