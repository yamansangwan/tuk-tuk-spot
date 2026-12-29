const test = require("node:test");
const assert = require("node:assert/strict");
const {
  classifySearchRadius,
  distanceInKm,
} = require("../src/utils/geo");

test("distanceInKm is zero for identical points and symmetric", () => {
  assert.equal(distanceInKm(26.8467, 80.9467, 26.8467, 80.9467), 0);
  assert.equal(
    distanceInKm(26.8467, 80.9467, 26.86, 80.94),
    distanceInKm(26.86, 80.94, 26.8467, 80.9467)
  );
});

test("classifies the red and orange radius boundaries exactly", () => {
  assert.equal(classifySearchRadius(0), "nearby");
  assert.equal(classifySearchRadius(3), "nearby");
  assert.equal(classifySearchRadius(3.001), "farther");
  assert.equal(classifySearchRadius(5), "farther");
  assert.equal(classifySearchRadius(5.001), null);
});
