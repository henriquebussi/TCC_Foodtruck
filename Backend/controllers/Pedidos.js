import { randomUUID } from "node:crypto";
import moment from "moment-timezone";
import { Op } from "sequelize";
import database from "../config/database.js";
import Pedidos from "../models/Pedidos.js";
import ItemPedido from "../models/ItemPedido.js";
import { field, positiveInt, requireThat } from "../http.js";
import { calcularItens, cents, money } from "./ItemPedido.js";
import { checkout, online } from "./Pagamento.js";

const ativos = ["em preparação", "pronto para entrega"];
const zone = "America/Sao_Paulo";

export function intervalo(filtro, data, agora = new Date()) {
  const inicio = moment(agora).tz(zone).startOf("day");
  const fim = inicio.clone().add(1, "day");
  switch (filtro) {
    case "hoje":
      break;
    case "semana":
      inicio.subtract(6, "days");
      break;
    case "mes":
      inicio.startOf("month");
      break;
    case "data_especifica": {
      const dia = moment.tz(data, "YYYY-MM-DD", true, zone);
      requireThat(typeof data === "string" && dia.isValid(), "Data inválida.");
      return [dia.toDate(), dia.clone().add(1, "day").toDate()];
    }
    default:
      requireThat(false, "Filtro inválido.");
  }
  return [inicio.toDate(), fim.toDate()];
}

export function contato(body) {
  const telefone = String(body.telefone ?? "").replace(/\D/g, "");
  requireThat(/^\d{10,11}$/.test(telefone), "Telefone inválido. Informe o DDD e o número.");
  return { nome_cliente: field(body.nome_cliente, 50, "nome"), telefone };
}

function entrega(body) {
  requireThat(typeof body.CEP === "string" && /^\d{8}$/.test(body.CEP), "CEP inválido.");
  return {
    ...contato(body),
    CEP: body.CEP,
    rua: field(body.rua, 120, "rua"),
    bairro: field(body.bairro, 80, "bairro"),
    cidade: field(body.cidade, 80, "cidade"),
    Numero: positiveInt(body.Numero),
    Complemento: body.Complemento ? field(body.Complemento, 50, "complemento") : null,
  };
}

// Valor em dinheiro que o cliente entregará, para o entregador levar o troco.
export function validarTroco(bruto, tipo_pagamento, Total) {
  if (bruto === undefined || bruto === null || bruto === "") return null;
  requireThat(tipo_pagamento === "Dinheiro", "O troco só se aplica a pagamento em dinheiro.");
  const valor = String(bruto).trim().replace(",", ".");
  requireThat(/^\d{1,7}(\.\d{1,2})?$/.test(valor), "Valor do troco inválido.");
  requireThat(
    cents(valor) >= cents(Total),
    "O valor para troco deve ser maior ou igual ao total do pedido.",
  );
  return money(cents(valor));
}

export async function postPedidos(req, res) {
  const { tipo_pedido, tipo_pagamento, itens, Mesa } = req.body;
  const local = tipo_pedido === "comer no local";
  requireThat(local || tipo_pedido === "delivery", "Tipo de pedido inválido.");
  requireThat(["Dinheiro", "PIX", "Cartão"].includes(tipo_pagamento), "Forma de pagamento inválida.");
  const digital = !local && tipo_pagamento !== "Dinheiro";
  if (digital) requireThat(online(), "Pagamento online indisponível. Escolha dinheiro.", 503);
  const balcao = !local && req.body.retirada === true;
  const dados = local
    ? { Mesa: positiveInt(Mesa, 6), id_funcionario: req.funcionario.id }
    : balcao
      ? { ...contato(req.body), retirada: true }
      : entrega(req.body);

  const resultado = await database.transaction(async (transaction) => {
    if (local) {
      const aberta = await Pedidos.findOne({
        where: { Mesa: dados.Mesa, Status: ativos },
        transaction,
        lock: true,
      });
      requireThat(!aberta, "A mesa já tem uma comanda aberta. Atualize a lista.", 409);
    }
    const linhas = await calcularItens(itens, transaction);
    const Total = money(linhas.reduce((s, item) => s + cents(item.subtotal), 0));
    if (req.body.Total !== undefined)
      requireThat(
        cents(req.body.Total) === cents(Total),
        "Os preços mudaram. Atualize o carrinho.",
        409,
      );
    const pedido = await Pedidos.create(
      {
        ...dados,
        tipo_pedido,
        tipo_pagamento,
        troco_para: local ? null : validarTroco(req.body.troco_para, tipo_pagamento, Total),
        Total,
        Status: digital ? "aguardando pagamento" : "em preparação",
        referencia: digital ? randomUUID() : null,
      },
      { transaction },
    );
    await ItemPedido.bulkCreate(
      linhas.map((item) => ({ ...item, id_pedido: pedido.ID })),
      { transaction },
    );
    const init_point = digital ? await checkout(pedido) : undefined;
    return {
      pedido: { ID: pedido.ID, Total, Status: pedido.Status, referencia: pedido.referencia },
      init_point,
    };
  });
  res.status(201).json(resultado);
}

export async function getPedidos(req, res) {
  const where = {};
  if (req.query.ativos === "1") where.Status = ativos;
  if (req.path === "/pedidos/mesa") where.Mesa = positiveInt(req.query.Mesa, 6);
  if (req.path === "/pedidos/CEP") where.CEP = field(req.query.CEP, 8, "CEP");
  if (req.path === "/pedidos/delivery") where.tipo_pedido = "delivery";
  if (req.path === "/pedidos/data") {
    const [inicio, fim] = intervalo(req.body.filtro, req.body.data);
    where.data_criacao = { [Op.gte]: inicio, [Op.lt]: fim };
  }
  const pedidos = await Pedidos.findAll({
    where,
    include: ["itens"],
    attributes: { exclude: ["referencia"] },
    order: [["ID", "DESC"]],
  });
  res.json({ pedidos });
}

export async function updatePedidos(req, res) {
  const id = positiveInt(req.params.id);
  const { Status } = req.body;
  await database.transaction(async (transaction) => {
    const pedido = await Pedidos.findByPk(id, { transaction, lock: true });
    requireThat(pedido, "Pedido não encontrado.", 404);
    requireThat(
      ativos.includes(pedido.Status) &&
        (Status === "entregue" ||
          Status === "cancelado" ||
          (Status === "pronto para entrega" && pedido.Status === "em preparação")),
      "Mudança de status inválida.",
      409,
    );
    requireThat(
      Status !== "cancelado" || !pedido.referencia,
      "Confira o estorno no Mercado Pago antes de cancelar um pedido pago.",
      409,
    );
    await pedido.update({ Status, id_funcionario: req.funcionario.id }, { transaction });
  });
  res.sendStatus(204);
}

export async function deletePedidos(req, res) {
  const ID = positiveInt(req.body.id);
  requireThat(
    await Pedidos.destroy({ where: { ID, Status: "cancelado", referencia: null } }),
    "Somente pedidos cancelados sem pagamento online podem ser excluídos.",
    409,
  );
  res.sendStatus(204);
}
