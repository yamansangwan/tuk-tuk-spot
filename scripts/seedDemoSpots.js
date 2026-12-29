require("dotenv").config();

const { connectDB, disconnectDB } = require("../src/config/db");
const Spot = require("../src/models/spot.model");
const { DEMO_SPOTS } = require("../src/data/demoSpots");

function buildSeedOperations() {
  const seededAt = new Date();
  return DEMO_SPOTS.map((spot) => ({
    updateOne: {
      filter: { seedKey: spot.seedKey },
      update: {
        $set: {
          name: spot.name,
          address: spot.address,
          city: spot.city,
          state: spot.state,
          category: spot.category,
          description: spot.description,
          geo: { type: "Point", coordinates: spot.coordinates },
          status: "active",
          isDemo: true,
        },
        $setOnInsert: {
          seedKey: spot.seedKey,
          createdAt: seededAt,
          updatedAt: seededAt,
        },
      },
      upsert: true,
    },
  }));
}

async function seedDemoSpots() {
  let connected = false;
  try {
    connected = await connectDB();
    if (!connected) {
      throw new Error("Could not connect to MongoDB; demo spots were not seeded.");
    }

    await Spot.createIndexes();
    const result = await Spot.bulkWrite(buildSeedOperations(), {
      ordered: true,
      timestamps: false,
    });
    console.log(
      `[seed] Demo spots ready: ${DEMO_SPOTS.length} records ` +
        `(${result.upsertedCount} inserted, ${result.modifiedCount} updated).`
    );
  } catch (error) {
    console.error("[seed] Demo spot seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (connected) await disconnectDB();
  }
}

if (require.main === module) {
  seedDemoSpots();
}

module.exports = {
  buildSeedOperations,
  seedDemoSpots,
};
