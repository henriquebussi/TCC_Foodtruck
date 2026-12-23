import moment from "moment-timezone";
import Estoque from "../models/Estoque.js";
import { field, positiveInt, requireThat } from "../http.js";

const zone = "America/Sao_Paulo";

function dados({ nome, quantidade, data_entrada }) {
  const data = moment.tz(data_entrada, "YYYY-MM-DD", true, zone);
  requireThat(
    typeof data_entrada === "string" && data.isValid() && data.year() >= 1000,
    "Validade inválida.",
  );
  requireThat(
    Number.isInteger(quantidade) && quantidade >= 0 && quantidade <= 2147483647,
    "Quantidade inválida.",
  );
  return {
    nome: field(nome, 50, "nome"),
    quantidade,
    data_entrada: data.toDate(),
    disponibilidade: quantidade > 0 ? "disponível" : "indisponível",
  };
}

export async function getEstoque(req, res) {
  const rows = await Estoque.findAll({ order: [["nome", "ASC"]] });
  const itens = rows.map((row) => ({
    ...row.toJSON(),
    data_entrada: moment(row.data_entrada).tz(zone).format("YYYY-MM-DD"),
  }));
  res.json({ itens });
}

export async function postEstoque(req, res) {
  const item = await Estoque.create(dados(req.body));
  res.status(201).json({ item });
}

export async function updateEstoque(req, res) {
  const item = await Estoque.findByPk(positiveInt(req.body.id));
  requireThat(item, "Item não encontrado.", 404);
  res.json({ item: await item.update(dados(req.body)) });
}

export async function deleteEstoque(req, res) {
  const id = positiveInt(req.body.id);
  requireThat(await Estoque.destroy({ where: { id } }), "Item não encontrado.", 404);
  res.sendStatus(204);
}
