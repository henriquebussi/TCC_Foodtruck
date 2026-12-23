import database from "./config/database.js";
import { initialize } from "./schema.js";

try {
  await initialize();
} finally {
  await database.close();
}
