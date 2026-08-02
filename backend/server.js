import "dotenv/config";
import app from "./src/app.js";
import { connectDatabase } from "./src/config/database.js";

const port = Number(process.env.PORT || 5000);
await connectDatabase();
app.listen(port, () => console.log(`WishGenie API listening on ${port}`));
