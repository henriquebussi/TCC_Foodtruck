import app from "./app.js";
import { initialize } from "./schema.js";

if (process.env.VERCEL !== "1") {
  await initialize();
  const port = process.env.PORT || 3001;
  app.listen(port, () => console.log("API disponível na porta " + port));
}
export default app;
