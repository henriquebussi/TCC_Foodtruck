import express from "express";
import cors from "cors";
import routes from "./routes/routes.js";

const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: process.env.APP_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "64kb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(["/api", "/"], routes);
app.use((req, res) => res.status(404).json({ error: "Rota não encontrada." }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({ error: "Registro já cadastrado." });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido." });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error("Erro na API", err.name, err.original?.code);
  res.status(500).json({ error: "Erro interno do servidor." });
});

export default app;
