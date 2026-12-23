import Funcionario from "../models/ListaFuncionarios.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { jwtSecret } from "../middleware/Middleware.js";
import { field, positiveInt, requireThat } from "../http.js";

const attributes = ["id", "nome", "email", "tipo_funcionario"];

export async function postLogin(req, res) {
  const email = field(req.body.email, 100, "e-mail").toLowerCase();
  const { senha } = req.body;
  const user = await Funcionario.findOne({ where: { email } });
  requireThat(
    user && typeof senha === "string" && (await bcrypt.compare(senha, user.senha)),
    "Credenciais inválidas.",
    401,
  );
  const token = jwt.sign({ id: user.id }, jwtSecret(), { expiresIn: "24h" });
  res.json({ token, tipo_funcionario: user.tipo_funcionario, nome: user.nome });
}

export async function listarTodosFuncionarios(req, res) {
  res.json(await Funcionario.findAll({ attributes, order: [["nome", "ASC"]] }));
}

async function dados(body, editando = false) {
  const nome = field(body.nome, 50, "nome");
  const email = field(body.email, 100, "e-mail").toLowerCase();
  const { tipo_funcionario, senha } = body;
  requireThat(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "E-mail inválido.");
  requireThat(["Administrador", "Funcionario"].includes(tipo_funcionario), "Perfil inválido.");
  const values = { nome, email, tipo_funcionario };
  if (!editando || senha) {
    requireThat(
      typeof senha === "string" && senha.trim().length >= 8 && !bcrypt.truncates(senha),
      "Use uma senha com pelo menos 8 caracteres e no máximo 72 bytes.",
    );
    values.senha = await bcrypt.hash(senha, 10);
  }
  return values;
}

export async function postCadastro(req, res) {
  const user = await Funcionario.create(await dados(req.body));
  res.status(201).json({ id: user.id });
}

export async function updateUsuario(req, res) {
  const user = await Funcionario.findByPk(positiveInt(req.body.id));
  requireThat(user, "Funcionário não encontrado.", 404);
  const values = await dados(req.body, true);
  requireThat(
    user.id !== req.funcionario.id || values.tipo_funcionario === "Administrador",
    "Você não pode remover seu próprio acesso administrativo.",
    409,
  );
  await user.update(values);
  res.json({ id: user.id });
}

export async function deleteLogin(req, res) {
  const id = positiveInt(req.body.id);
  requireThat(id !== req.funcionario.id, "Você não pode excluir a própria conta.", 409);
  requireThat(await Funcionario.destroy({ where: { id } }), "Funcionário não encontrado.", 404);
  res.sendStatus(204);
}
