import bcrypt from "bcryptjs";
import database from "./config/database.js";
import { initialize } from "./schema.js";
import Funcionario from "./models/ListaFuncionarios.js";
import Produto from "./models/ItemCardapio.js";
import Estoque from "./models/Estoque.js";
import Pedido from "./models/Pedidos.js";
import Item from "./models/ItemPedido.js";
import { calcularItens, cents, money } from "./controllers/ItemPedido.js";

const produtos = [
  [
    "Hot dog prensado",
    "Salsicha, molho de tomate, milho, maionese e batata palha.",
    16,
    "hotdog",
    "hotdog.svg",
  ],
  ["Hot dog com bacon", "Salsicha, bacon crocante, queijo e molho da casa.", 21, "hotdog", "hotdog.svg"],
  ["Pastel de carne", "Carne moída, cebola e azeitonas verdes.", 12, "pastel", "pastel.svg"],
  ["Pastel de queijo", "Massa crocante com muçarela e orégano.", 11, "pastel", "pastel.svg"],
  ["Fritas da casa", "Porção de 300 g com maionese de alho.", 18.5, "porcao", "batata.svg"],
  ["Fritas com cheddar", "Batata frita com creme de cheddar e bacon.", 26, "porcao", "batata.svg"],
  ["Limonada", "Limão, gelo e hortelã. Copo de 400 ml.", 8, "bebida", "bebida.svg"],
  ["Refrigerante", "Cola gelada. Lata de 350 ml.", 6.5, "bebida", "bebida.svg"],
  ["Suco de laranja", "Suco natural de laranja. Copo de 400 ml.", 9, "bebida", "bebida.svg"],
  ["X-Salada", "Hambúrguer, muçarela, alface, tomate e maionese.", 23.9, "hamburguer", "salada.png"],
  [
    "Clássico da casa",
    "Pão brioche, carne grelhada, queijo e molho especial.",
    24,
    "hamburguer",
    "classico.jpg",
  ],
  [
    "Duplo Sanctus",
    "Dois hambúrgueres, queijo, cebola e molho da casa.",
    32.9,
    "hamburguer",
    "duplo.png",
  ],
];

const estoque = [
  ["Pão brioche", 48, 4],
  ["Hambúrguer bovino", 60, 28],
  ["Muçarela", 45, 10],
  ["Bacon", 24, 15],
  ["Alface", 8, 3],
  ["Tomate", 22, 5],
  ["Batata congelada", 32, 60],
  ["Salsicha", 30, 20],
  ["Limão", 18, 7],
  ["Refrigerante em lata", 50, 90],
];

const pedidos = [
  [
    "Lia Souza",
    null,
    "em preparação",
    0,
    [
      [9, 2, "Sem cebola"],
      [6, 1],
    ],
  ],
  [
    "Caio Lima",
    null,
    "pronto para entrega",
    0,
    [
      [0, 1],
      [4, 1],
      [7, 2],
    ],
  ],
  [
    "Bia Ramos",
    2,
    "em preparação",
    0,
    [
      [11, 1],
      [8, 1],
    ],
  ],
  [
    "Rui Alves",
    5,
    "em preparação",
    0,
    [
      [2, 2],
      [3, 1],
    ],
  ],
  [
    "Ana Rosa",
    3,
    "entregue",
    0,
    [
      [10, 2],
      [5, 1],
    ],
  ],
  [
    "Davi Dias",
    null,
    "entregue",
    1,
    [
      [1, 1],
      [6, 1],
    ],
  ],
  ["Eva Costa", 4, "cancelado", 2, [[4, 1]]],
  [
    "Noé Reis",
    1,
    "entregue",
    5,
    [
      [10, 1],
      [7, 1],
    ],
  ],
  [
    "Isa Melo",
    null,
    "entregue",
    10,
    [
      [9, 1],
      [4, 1],
    ],
  ],
];

async function seed(transaction) {
  const senha = process.env.DEMO_PASSWORD;
  if (!senha || senha.trim().length < 12 || bcrypt.truncates(senha)) {
    throw new Error("Defina DEMO_PASSWORD com pelo menos 12 caracteres e até 72 bytes.");
  }
  for (const [nome, email, tipo_funcionario] of [
    ["Admin Demo", "admin@foodtruck.test", "Administrador"],
    ["Equipe Demo", "equipe@foodtruck.test", "Funcionario"],
  ]) {
    if (!(await Funcionario.findOne({ where: { email }, transaction }))) {
      await Funcionario.create(
        { nome, email, tipo_funcionario, senha: await bcrypt.hash(senha, 10) },
        { transaction },
      );
    }
  }
  const catalogo = [];
  for (const [nome, descricao, preco, tipo, arquivo] of produtos) {
    const existente = await Produto.findOne({ where: { nome }, transaction });
    catalogo.push(
      existente ||
        (await Produto.create(
          {
            nome,
            descricao,
            preco,
            tipo,
            imagem: "/cardapio/" + arquivo,
            disponibilidade: "disponível",
          },
          { transaction },
        )),
    );
  }
  for (const [nome, quantidade, dias] of estoque) {
    if (await Estoque.findOne({ where: { nome }, transaction })) continue;
    await Estoque.create(
      {
        nome,
        quantidade,
        data_entrada: new Date(Date.now() + dias * 86400000),
        disponibilidade: "disponível",
      },
      { transaction },
    );
  }
  // Não ocupar mesas nem misturar vendas fictícias em uma base que já recebe pedidos.
  if (await Pedido.count({ transaction })) return;
  for (const [nome_cliente, Mesa, Status, dias, itens] of pedidos) {
    const linhas = await calcularItens(
      itens.map(([index, quantidade, observacao]) => ({
        id_item_do_cardapio: catalogo[index].id,
        quantidade,
        observacao,
      })),
      transaction,
    );
    const Total = money(linhas.reduce((s, item) => s + cents(item.subtotal), 0));
    const data_criacao = new Date(Date.now() - dias * 86400000);
    const endereco = Mesa
      ? {}
      : {
          telefone: "47988336030",
          CEP: "89270000",
          rua: "Rua das Flores",
          Numero: 100 + linhas.length,
          bairro: "Centro",
          cidade: "Guaramirim",
        };
    const pedido = await Pedido.create(
      {
        nome_cliente,
        Mesa,
        Status,
        tipo_pedido: Mesa ? "comer no local" : "delivery",
        tipo_pagamento: "Dinheiro",
        Total,
        data_criacao,
        data_entrega: Status === "entregue" ? data_criacao : null,
        ...endereco,
      },
      { transaction },
    );
    await Item.bulkCreate(
      linhas.map((item) => ({ ...item, id_pedido: pedido.ID })),
      { transaction },
    );
  }
}

try {
  await initialize();
  await database.transaction(seed);
  for (const model of [Funcionario, Produto, Estoque, Pedido, Item])
    console.log(model.tableName, await model.count());
} finally {
  await database.close();
}
