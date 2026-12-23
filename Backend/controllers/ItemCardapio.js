import { Op } from "sequelize";
import ItemCardapio from "../models/ItemCardapio.js";
import ItemPedido from "../models/ItemPedido.js";
import database from "../config/database.js";
import { field, positiveInt, requireThat } from "../http.js";

export async function getLanches(req, res) {
  const where = {};
  if (req.query.id) where.id = positiveInt(req.query.id);
  if (req.query.descricao)
    where.descricao = { [Op.like]: `%${field(req.query.descricao, 100, "descrição")}%` };
  res.json(await ItemCardapio.findAll({ where, order: [["id", "ASC"]] }));
}

function dados(body) {
  const { disponibilidade, tipo, preco } = body;
  const imagem = field(body.imagem, 255, "imagem");
  requireThat(
    /^https?:\/\/\S+$/i.test(imagem) || (/^\/[\w./-]+$/.test(imagem) && !imagem.startsWith("//")),
    "Informe a URL ou o caminho da imagem.",
  );
  requireThat(
    ["string", "number"].includes(typeof preco) &&
      /^\d{1,8}(\.\d{1,2})?$/.test(preco) &&
      Number(preco) > 0,
    "Preço inválido.",
  );
  for (const [key, value] of Object.entries({ disponibilidade, tipo })) {
    requireThat(
      ItemCardapio.rawAttributes[key].values.includes(value),
      "Categoria ou disponibilidade inválida.",
    );
  }
  return {
    nome: field(body.nome, 50, "nome"),
    descricao: field(body.descricao, 100, "descrição"),
    imagem,
    disponibilidade,
    tipo,
    preco,
  };
}

export async function postLanches(req, res) {
  const novoLanche = await ItemCardapio.create(dados(req.body));
  res.status(201).json({ novoLanche });
}

export async function updateLanches(req, res) {
  const lanche = await ItemCardapio.findByPk(positiveInt(req.body.id));
  requireThat(lanche, "Lanche não encontrado.", 404);
  res.json({ updateLanche: await lanche.update(dados(req.body)) });
}

export async function deleteLanches(req, res) {
  const id = positiveInt(req.body.id);
  await database.transaction(async (transaction) => {
    const lanche = await ItemCardapio.findByPk(id, { transaction, lock: true });
    requireThat(lanche, "Lanche não encontrado.", 404);
    const usado = await ItemPedido.findOne({ where: { id_item_do_cardapio: id }, transaction });
    requireThat(
      !usado,
      "Este item tem pedidos. Marque-o como indisponível para preservar o histórico.",
      409,
    );
    await lanche.destroy({ transaction });
  });
  res.sendStatus(204);
}
