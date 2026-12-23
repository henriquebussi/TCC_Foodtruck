import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { intervalo, contato, validarTroco } from "../controllers/Pedidos.js";
import { assinaturaValida } from "../controllers/Pagamento.js";
import { cents, money } from "../controllers/ItemPedido.js";
import { positiveInt } from "../http.js";
import { adicionar, lerCarrinho } from "../../Frontend/src/Services/carrinho.js";
import { alertasEstoque, diasParaVencer, hojeSP } from "../../Frontend/src/Services/estoque.js";
import { formatarTelefone, tempoDecorrido } from "../../Frontend/src/Services/formatacao.js";

test("datas usam o dia de São Paulo mesmo com o servidor em UTC", () => {
  const [inicio, fim] = intervalo("data_especifica", "2026-02-28");
  assert.equal(inicio.toISOString(), "2026-02-28T03:00:00.000Z");
  assert.equal(fim.toISOString(), "2026-03-01T03:00:00.000Z");
  assert.throws(() => intervalo("data_especifica", "2026-02-29"));
  assert.throws(() => intervalo("data_especifica"));
});

test("últimos sete dias inclui hoje e os seis dias anteriores", () => {
  const [inicio, fim] = intervalo("semana", null, new Date("2026-12-01T01:00:00Z"));
  assert.equal(inicio.toISOString(), "2026-11-24T03:00:00.000Z");
  assert.equal(fim.toISOString(), "2026-12-01T03:00:00.000Z");
});

test("centavos, quantidades e limites", () => {
  assert.equal(money(cents("0.10") + cents("0.20")), "0.30");
  assert.throws(() => money(10000000000));
  for (const invalid of [0, -1, 1.1, NaN, 100, {}, true, "-2"])
    assert.throws(() => positiveInt(invalid, 99));
});

test("assinatura da notificação depende do pagamento e do pedido HTTP", () => {
  const hash = createHmac("sha256", "teste").update("id:123;request-id:abc;ts:42;").digest("hex");
  const signature = "ts=42,v1=" + hash;
  assert.equal(assinaturaValida("123", "abc", signature, "teste"), true);
  assert.equal(assinaturaValida("124", "abc", signature, "teste"), false);
  assert.equal(assinaturaValida("123", "abc", "ts=42,v1=xyz", "teste"), false);
});

test("carrinho mantém linhas com observações diferentes e limita quantidades", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let value = "JSON inválido";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => value,
      setItem: (key, v) => {
        value = v;
      },
    },
  });
  try {
    assert.deepEqual(lerCarrinho(), []);
    adicionar({ id: 2 }, 1, "sem cebola");
    adicionar({ id: 2 }, 1, "");
    adicionar({ id: 2 }, 3, "sem cebola");
    assert.equal(adicionar({ id: 2 }, 99, ""), false);
    assert.deepEqual(
      lerCarrinho().map((i) => i.quantidade),
      [4, 1],
    );
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
});

test("telefone do cliente é normalizado e validado", () => {
  assert.equal(contato({ nome_cliente: " Ana ", telefone: "(47) 98833-6030" }).telefone, "47988336030");
  assert.equal(contato({ nome_cliente: "Ana", telefone: "4733336030" }).telefone, "4733336030");
  for (const telefone of [undefined, "", "123", "(47) 8833-60", "479883360301"])
    assert.throws(() => contato({ nome_cliente: "Ana", telefone }));
});

test("troco só vale para dinheiro e cobre o total do pedido", () => {
  assert.equal(validarTroco(undefined, "Dinheiro", "26.00"), null);
  assert.equal(validarTroco("", "PIX", "26.00"), null);
  assert.equal(validarTroco("50,5", "Dinheiro", "26.00"), "50.50");
  assert.equal(validarTroco(26, "Dinheiro", "26.00"), "26.00");
  assert.throws(() => validarTroco("20", "Dinheiro", "26.00"));
  assert.throws(() => validarTroco("50", "PIX", "26.00"));
  assert.throws(() => validarTroco("abc", "Dinheiro", "26.00"));
});

test("alertas de estoque consideram validade e quantidade", () => {
  const hoje = "2026-12-20";
  const tipos = (item) => alertasEstoque(item, hoje).map((a) => a.tipo);
  assert.equal(diasParaVencer("2026-12-23", hoje), 3);
  assert.deepEqual(tipos({ data_entrada: "2027-01-30", quantidade: 40 }), []);
  assert.deepEqual(tipos({ data_entrada: "2026-12-19", quantidade: 40 }), ["vencido"]);
  assert.deepEqual(tipos({ data_entrada: "2026-12-23", quantidade: 8 }), ["vencendo", "baixo"]);
  assert.deepEqual(tipos({ data_entrada: "2027-03-01", quantidade: 0 }), ["zerado"]);
  assert.match(hojeSP(new Date("2026-12-21T01:30:00Z")), /^2026-12-20$/);
});

test("formatação de telefone e tempo de espera", () => {
  assert.equal(formatarTelefone("47988336030"), "(47) 98833-6030");
  assert.equal(formatarTelefone("4733336030"), "(47) 3333-6030");
  assert.equal(formatarTelefone("4"), "4");
  const agora = Date.parse("2026-12-20T12:00:00Z");
  assert.equal(tempoDecorrido("2026-12-20T11:59:50Z", agora), "agora");
  assert.equal(tempoDecorrido("2026-12-20T11:35:00Z", agora), "25 min");
  assert.equal(tempoDecorrido("2026-12-20T10:55:00Z", agora), "1h05");
  assert.equal(tempoDecorrido("2026-12-17T21:00:00Z", agora), "2d 15h");
});
