import jwt from "jsonwebtoken";
import Funcionario from "../models/ListaFuncionarios.js";
import { handle, requireThat } from "../http.js";

export function jwtSecret() {
  requireThat(process.env.JWT_SECRET, "Autenticação não configurada.", 503);
  return process.env.JWT_SECRET;
}

export const verificarToken = handle(async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
  requireThat(token, "Faça login para continuar.", 401);
  const secret = jwtSecret();
  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ error: "Sessão inválida ou expirada." });
  }
  const user = await Funcionario.findByPk(payload.id, { attributes: { exclude: ["senha"] } });
  requireThat(user, "Usuário não encontrado.", 401);
  requireThat(["Administrador", "Funcionario"].includes(user.tipo_funcionario), "Acesso negado.", 403);
  req.funcionario = user;
  next();
});

export function administrador(req, res, next) {
  requireThat(req.funcionario.tipo_funcionario === "Administrador", "Acesso negado.", 403);
  next();
}
