import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHmac } from "node:crypto";
import { once } from "node:events";

test(
  "API com MariaDB isolado",
  { skip: !process.env.TEST_MYSQL_URL && "Defina TEST_MYSQL_URL para um banco *_test com seed" },
  async (t) => {
    assert.match(new URL(process.env.TEST_MYSQL_URL).pathname, /_test$/);
    process.env.MYSQL_URL = process.env.TEST_MYSQL_URL;
    process.env.MERCADO_PAGO_ACCESS_TOKEN = "";
    const { default: handler } = await import("../../api/index.js");
    const { default: db } = await import("../config/database.js");
    const server = createServer(handler);
    server.listen(0, "127.0.0.1");
    t.after(async () => {
      server.close();
      await db.close();
    });
    await once(server, "listening");
    const base = "http://127.0.0.1:" + server.address().port;
    const request = globalThis.fetch;
    async function api(path, status, method = "GET", data, token, headers = {}) {
      const response = await request(base + path, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...headers,
        },
        body: JSON.stringify(data),
      });
      const result = await response.text();
      assert.equal(response.status, status, method + " " + path + " retornou " + response.status);
      return result && response.headers.get("content-type")?.includes("json")
        ? JSON.parse(result)
        : null;
    }
    const login = async (user) =>
      (
        await api("/api/login", 200, "POST", {
          email: user + "@foodtruck.test",
          senha: process.env.DEMO_PASSWORD,
        })
      ).token;
    const equipe = await login("equipe");
    const admin = await login("admin");
    const produtos = await api("/api/lanches", 200);
    const item = { id_item_do_cardapio: produtos[0].id, quantidade: 2, observacao: "Sem molho" };
    const entrega = {
      tipo_pedido: "delivery",
      tipo_pagamento: "Dinheiro",
      nome_cliente: "Teste API",
      telefone: "(47) 98833-6030",
      CEP: "89270000",
      Numero: 23,
      rua: "Rua A",
      bairro: "Centro",
      cidade: "Guaramirim",
      itens: [item],
    };
    const mesa = { tipo_pedido: "comer no local", tipo_pagamento: "Dinheiro", Mesa: 6, itens: [item] };
    await t.test("rotas, permissões e dados privados", async () => {
      const [viaRewrite] = await api("/api/index?path=lanches&id=" + produtos[0].id, 200);
      assert.equal(viaRewrite.id, produtos[0].id);
      await api("/api/estoque", 401);
      await api("/api/pedidos", 401, "GET", undefined, "expirado");
      await api("/api/pedidos", 401, "POST", mesa);
      await api("/api/cadastro", 403, "POST", {}, equipe);
      await api("/api/usuarios", 403, "GET", undefined, equipe);
      const users = await api("/api/usuarios", 200, "GET", undefined, admin);
      assert.ok(users.every((u) => !("senha" in u)));
      const user = users.find((u) => u.email === "admin@foodtruck.test");
      await api("/api/delete/usuario", 409, "DELETE", { id: user.id }, admin);
      await api("/api/lanches/delete", 409, "DELETE", { id: produtos[0].id }, admin);
    });
    await t.test("edição por ID, senha preservada e estoque sem saldo", async () => {
      const produto = {
        nome: "Teste de cadastro",
        descricao: "Item temporário",
        preco: "15.99",
        disponibilidade: "disponível",
        imagem: "/cardapio/salada.png",
        tipo: "hamburguer",
      };
      const { novoLanche } = await api("/api/lanches", 201, "POST", produto, admin);
      const id = novoLanche.id;
      await api(
        "/api/lanches/update",
        200,
        "PUT",
        { ...produto, id, preco: 12, disponibilidade: "temporariamente fora de estoque" },
        admin,
      );
      await api("/api/pedidos", 409, "POST", {
        ...entrega,
        itens: [{ ...item, id_item_do_cardapio: id }],
      });
      await api("/api/lanches/delete", 204, "DELETE", { id }, admin);
      const estoque = { nome: "Ingrediente teste", quantidade: 5, data_entrada: "2031-02-28" };
      const { item: insumo } = await api("/api/estoque", 201, "POST", estoque, equipe);
      await api("/api/estoque/update", 200, "PUT", { ...estoque, id: insumo.id, quantidade: 0 }, equipe);
      const { itens } = await api("/api/estoque", 200, "GET", undefined, equipe);
      const salvo = itens.find((row) => row.id === insumo.id);
      assert.equal(salvo.data_entrada, estoque.data_entrada);
      assert.equal(salvo.disponibilidade, "indisponível");
      await api("/api/estoque/delete", 204, "DELETE", { id: insumo.id }, equipe);
      const user = {
        nome: "Teste",
        email: "teste@foodtruck.test",
        senha: process.env.DEMO_PASSWORD,
        tipo_funcionario: "Funcionario",
      };
      const criado = await api("/api/cadastro", 201, "POST", user, admin);
      await api(
        "/api/usuarios/update",
        200,
        "PUT",
        { ...user, id: criado.id, nome: "Teste editado", senha: "" },
        admin,
      );
      const token = await login("teste");
      await api("/api/delete/usuario", 204, "DELETE", { id: criado.id }, admin);
      await api("/api/estoque", 401, "GET", undefined, token);
    });
    const pedidos = async () => (await api("/api/pedidos", 200, "GET", undefined, equipe)).pedidos;
    await t.test("pedido inválido ou sem provedor não grava venda parcial", async () => {
      const anterior = (await pedidos()).length;
      await api("/api/pedidos", 400, "POST", { ...entrega, itens: [] });
      await api("/api/pedidos", 409, "POST", {
        ...entrega,
        itens: [item, { ...item, id_item_do_cardapio: 2147483647 }],
      });
      await api("/api/pedidos", 409, "POST", { ...entrega, Total: 1 });
      await api("/api/pedidos", 503, "POST", { ...entrega, tipo_pagamento: "PIX" });
      await api("/api/pedidos", 400, "POST", { ...entrega, telefone: "123" });
      await api("/api/pedidos", 400, "POST", { ...entrega, troco_para: "1" });
      assert.equal((await pedidos()).length, anterior);
    });
    await t.test("retirada no balcão dispensa endereço e guarda telefone e troco", async () => {
      const { nome_cliente, telefone } = entrega;
      const balcao = { tipo_pedido: "delivery", retirada: true, tipo_pagamento: "Dinheiro", nome_cliente, telefone, itens: [item] };
      await api("/api/pedidos", 400, "POST", { ...balcao, telefone: undefined });
      const { pedido } = await api("/api/pedidos", 201, "POST", { ...balcao, troco_para: "500" });
      const salvo = (await pedidos()).find((p) => p.ID === pedido.ID);
      assert.equal(salvo.retirada, true);
      assert.equal(salvo.telefone, "47988336030");
      assert.equal(Number(salvo.troco_para), 500);
      assert.equal(salvo.CEP, null);
      await api("/api/pedidos/" + pedido.ID + "/status", 204, "PATCH", { Status: "cancelado" }, equipe);
    });
    await t.test("comanda persiste total, quantidade e horário de entrega", async () => {
      const { pedido } = await api("/api/pedidos", 201, "POST", mesa, equipe);
      const id = pedido.ID;
      const buscar = async () => (await pedidos()).find((p) => p.ID === id);
      await api("/api/pedidos", 409, "POST", mesa, equipe);
      const linha = await api("/api/itempedido", 201, "POST", { ...item, id_pedido: id }, equipe);
      assert.equal(linha.quantidade, 4);
      assert.equal(Number((await buscar()).Total), 4 * Number(produtos[0].preco));
      await api("/api/delete/itempedido", 204, "DELETE", { id: linha.id, unidade: true }, equipe);
      assert.equal(Number((await buscar()).Total), 3 * Number(produtos[0].preco));
      await api("/api/pedidos/" + id + "/status", 204, "PATCH", { Status: "entregue" }, equipe);
      assert.ok((await buscar()).data_entrega);
      await api("/api/itempedido", 409, "POST", { ...item, id_pedido: id }, equipe);
    });
    await t.test("checkout simulado, rollback, confirmação assinada e reenvio", async () => {
      Object.assign(process.env, {
        APP_URL: "https://example.test",
        MERCADO_PAGO_ACCESS_TOKEN: "teste",
        MERCADO_PAGO_WEBHOOK_SECRET: "local",
      });
      const body = { ...entrega, tipo_pagamento: "PIX" };
      const anterior = (await pedidos()).length;
      t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
      await api("/api/pedidos", 502, "POST", body);
      assert.equal((await pedidos()).length, anterior);
      let ref,
        amount = 1;
      globalThis.fetch.mock.mockImplementation(async (url, options) => {
        if (url.endsWith("/preferences")) {
          ref = JSON.parse(options.body).external_reference;
          return Response.json({ init_point: "https://example.test/checkout" });
        }
        return Response.json({
          status: "approved",
          currency_id: "BRL",
          transaction_amount: amount,
          external_reference: ref,
        });
      });
      process.env.MERCADO_PAGO_SANDBOX = "false";
      const { pedido } = await api("/api/pedidos", 201, "POST", body);
      assert.equal(pedido.referencia, ref);
      const status = async () => (await api("/api/pagamento/status/" + ref, 200)).status;
      const hook = "/api/webhook/mercadopago?data.id=123";
      await api(hook, 401, "POST", {});
      const hash = createHmac("sha256", "local").update("id:123;request-id:abc;ts:1;").digest("hex");
      const notify = () =>
        api(hook, 200, "POST", {}, null, { "x-request-id": "abc", "x-signature": "ts=1,v1=" + hash });
      await notify();
      assert.equal(await status(), "aguardando pagamento");
      amount = Number(pedido.Total);
      await notify();
      assert.equal(await status(), "em preparação");
      await api("/api/pedidos/" + pedido.ID + "/status", 204, "PATCH", { Status: "entregue" }, equipe);
      await notify();
      assert.equal(await status(), "entregue");
    });
  },
);
