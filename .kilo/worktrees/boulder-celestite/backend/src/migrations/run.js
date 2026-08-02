import "dotenv/config";
import { connectDatabase } from "../config/database.js";
import mongoose from "mongoose";
const migration = {
  id: "001-core-indexes",
  async up() {
    await mongoose.connection.collection("wishlists").createIndex({
      user: 1,
      type: 1,
      itemId: 1
    }, {
      unique: true
    });
  },
  async down() {
    await mongoose.connection.collection("wishlists").dropIndex("user_1_type_1_itemId_1").catch(() => {});
  }
};
await connectDatabase();
const collection = mongoose.connection.collection("migrations");
const applied = await collection.findOne({
  id: migration.id
});
if (process.argv.includes("--status")) console.log(applied ? `${migration.id}: applied` : `${migration.id}: pending`);else if (process.argv.includes("--rollback")) {
  if (applied) {
    await migration.down();
    await collection.deleteOne({
      id: migration.id
    });
    console.log("Rollback complete");
  }
} else if (!applied) {
  await migration.up();
  await collection.insertOne({
    id: migration.id,
    appliedAt: new Date()
  });
  console.log("Migration complete");
} else console.log("No pending migrations");
process.exit(0);
