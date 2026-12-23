import database from "../config/database.js";
import ItemPedido from "../models/ItemPedido.js";
import ItemCardapio from "../models/ItemCardapio.js";
import Pedidos from "../models/Pedidos.js";
import { field, positiveInt, requireThat } from "../http.js";

export const cents = (value) => Math.round(Number(value) * 100);

export function money(value) {
  requireThat(value >= 0 && value <= 9999999999, "Valor fora dos limites do pedido.");
  return (value / 100).toFixed(2);
}

export async function calcularItens(itens, transaction) {
  requireThat(Array.isArray(itens) && itens.length && itens.length <= 100, "Informe de 1 a 100 itens.");
  const ids = itens.map((item) => positiveInt(item?.id_item_do_cardapio));
  const produtos = await ItemCardapio.findAll({
    where: { id: ids },
    transaction,
    lock: transaction.LOCK.SHARE,
  });
  return itens.map((item, index) => {
    const produto = produtos.find((p) => p.id === ids[index]);
    requireThat(
      produto?.disponibilidade === "disponível" && cents(produto.preco) > 0,
      "Produto indisponível. Confira o cardápio.",
      409,
    );
    const quantidade = positiveInt(item.quantidade, 99);
    return {
      id_item_do_cardapio: produto.id,
      quantidade,
      preco_unitario: produto.preco,
      subtotal: money(cents(produto.preco) * quantidade),
      observacao: item.observacao ? field(item.observacao, 255, "observação") : null,
    };
  });
}

async function mesaAberta(id, transaction) {
  const pedido = await Pedidos.findByPk(id, { transaction, lock: true });
  requireThat(pedido, "Pedido não encontrado.", 404);
  requireThat(
    pedido.tipo_pedido === "comer no local" && pedido.Status === "em preparação",
    "Apenas comandas abertas podem ser alteradas.",
    409,
  );
  return pedido;
}

export async function postItemPedido(req, res) {
  const item = await database.transaction(async (transaction) => {
    const pedido = await mesaAberta(positiveInt(req.body.id_pedido), transaction);
    const [linha] = await calcularItens([req.body], transaction);
    const existente = await ItemPedido.findOne({
      where: {
        id_pedido: pedido.ID,
        id_item_do_cardapio: linha.id_item_do_cardapio,
        preco_unitario: linha.preco_unitario,
        observacao: linha.observacao,
      },
      transaction,
    });
    const novo = existente
      ? await existente.update(
          {
            quantidade: positiveInt(existente.quantidade + linha.quantidade, 99),
            subtotal: money(cents(existente.subtotal) + cents(linha.subtotal)),
          },
          { transaction },
        )
      : await ItemPedido.create({ ...linha, id_pedido: pedido.ID }, { transaction });
    await pedido.update({ Total: money(cents(pedido.Total) + cents(linha.subtotal)) }, { transaction });
    return novo;
  });
  res.status(201).json(item);
}

export async function deleteItemPedido(req, res) {
  const id = positiveInt(req.body.id);
  await database.transaction(async (transaction) => {
    const ref = await ItemPedido.findByPk(id, { transaction });
    requireThat(ref, "Item não encontrado.", 404);
    const pedido = await mesaAberta(ref.id_pedido, transaction);
    const item = await ItemPedido.findByPk(id, { transaction, lock: true });
    requireThat(item, "Item não encontrado.", 404);
    const reduzir = req.body.unidade === true && item.quantidade > 1;
    const total = cents(pedido.Total) - cents(reduzir ? item.preco_unitario : item.subtotal);
    requireThat(total > 0, "Para remover o último item, cancele a comanda.", 409);
    if (reduzir)
      await item.update(
        {
          quantidade: item.quantidade - 1,
          subtotal: money(cents(item.subtotal) - cents(item.preco_unitario)),
        },
        { transaction },
      );
    else await item.destroy({ transaction });
    await pedido.update({ Total: money(total) }, { transaction });
  });
  res.sendStatus(204);
}

export async function getItemPedidoByPedido(req, res) {
  const id_pedido = positiveInt(req.query.id_pedido);
  res.json(await ItemPedido.findAll({ where: { id_pedido } }));
}
