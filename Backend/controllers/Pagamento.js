import { createHmac, timingSafeEqual } from "node:crypto";
import Pedidos from "../models/Pedidos.js";
import { requireThat } from "../http.js";
import { cents } from "./ItemPedido.js";

const env = process.env;

export function online() {
  return Boolean(
    env.MERCADO_PAGO_ACCESS_TOKEN &&
    env.MERCADO_PAGO_WEBHOOK_SECRET &&
    /^https:\/\/[^/]+\/?$/.test(env.APP_URL),
  );
}

async function mercadoPago(path, body) {
  try {
    const response = await fetch("https://api.mercadopago.com" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + env.MERCADO_PAGO_ACCESS_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return await response.json();
  } catch {
    // A resposta do provedor pode incluir informações privadas.
  }
  requireThat(false, "Mercado Pago indisponível. Tente novamente.", 502);
}

export async function checkout(pedido) {
  const url = env.APP_URL.replace(/\/$/, "");
  const retorno = url + "/compracerta?ref=" + pedido.referencia;
  const excluded =
    pedido.tipo_pagamento === "PIX"
      ? ["credit_card", "debit_card", "ticket"]
      : ["bank_transfer", "ticket"];
  const preference = await mercadoPago("/checkout/preferences", {
    items: [
      {
        id: String(pedido.ID),
        title: "Sanctus Panis • Pedido #" + pedido.ID,
        quantity: 1,
        currency_id: "BRL",
        unit_price: Number(pedido.Total),
      },
    ],
    external_reference: pedido.referencia,
    payment_methods: { excluded_payment_types: excluded.map((id) => ({ id })), installments: 1 },
    back_urls: { success: retorno, pending: retorno, failure: url + "/compraerrada" },
    auto_return: "approved",
    notification_url: url + "/api/webhook/mercadopago?source_news=webhooks",
  });
  const destino =
    env.MERCADO_PAGO_SANDBOX === "true" ? preference.sandbox_init_point : preference.init_point;
  requireThat(destino, "Não foi possível iniciar o pagamento.", 502);
  return destino;
}

export function assinaturaValida(id, requestId, signature, secret) {
  if (!/^\d+$/.test(id) || !requestId || !signature || !secret) return false;
  const { ts, v1 } = Object.fromEntries(signature.split(",").map((s) => s.trim().split("=")));
  if (!/^\d+$/.test(ts) || !/^[a-f\d]{64}$/i.test(v1)) return false;
  const expected = createHmac("sha256", secret)
    .update(`id:${id};request-id:${requestId};ts:${ts};`)
    .digest();
  return timingSafeEqual(expected, Buffer.from(v1, "hex"));
}

export async function webhookMercadoPago(req, res) {
  requireThat(online(), "Pagamento online desativado.", 503);
  const id = req.query["data.id"];
  requireThat(
    assinaturaValida(
      id,
      req.get("x-request-id"),
      req.get("x-signature"),
      env.MERCADO_PAGO_WEBHOOK_SECRET,
    ),
    "Assinatura inválida.",
    401,
  );
  const payment = await mercadoPago("/v1/payments/" + id);
  // Uma notificação atrasada nunca deve reabrir um pedido já entregue.
  if (payment.external_reference && payment.status === "approved" && payment.currency_id === "BRL") {
    const pedido = await Pedidos.findOne({ where: { referencia: payment.external_reference } });
    if (pedido && cents(payment.transaction_amount) === cents(pedido.Total)) {
      await Pedidos.update(
        { Status: "em preparação" },
        { where: { ID: pedido.ID, Status: "aguardando pagamento" } },
      );
    }
  }
  res.sendStatus(200);
}

export async function verificarStatusPagamento(req, res) {
  const referencia = req.params.referencia;
  requireThat(/^[\da-f-]{36}$/.test(referencia), "Referência inválida.");
  const pedido = await Pedidos.findOne({ where: { referencia }, attributes: ["Status"] });
  requireThat(pedido, "Pedido não encontrado.", 404);
  res.json({ status: pedido.Status });
}
