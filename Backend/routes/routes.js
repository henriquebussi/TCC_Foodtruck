import express from "express";
import { postLanches, getLanches, updateLanches, deleteLanches } from "../controllers/ItemCardapio.js";
import {
  postLogin,
  postCadastro,
  deleteLogin,
  listarTodosFuncionarios,
  updateUsuario,
} from "../controllers/ListaFuncionarios.js";
import { postItemPedido, deleteItemPedido, getItemPedidoByPedido } from "../controllers/ItemPedido.js";
import { postPedidos, getPedidos, updatePedidos, deletePedidos } from "../controllers/Pedidos.js";
import { online, webhookMercadoPago, verificarStatusPagamento } from "../controllers/Pagamento.js";
import { postEstoque, getEstoque, updateEstoque, deleteEstoque } from "../controllers/Estoque.js";
import { administrador, verificarToken } from "../middleware/Middleware.js";
import { handle } from "../http.js";

const routes = express.Router({ caseSensitive: true, strict: true });

routes.get("/", (req, res) => res.json({ message: "Sanctus Panis" }));
routes.get(["/lanches", "/lanches/descricao"], handle(getLanches));
routes.post("/login", handle(postLogin));
routes.get("/pagamento", (req, res) => res.json({ online: online() }));
routes.get("/pagamento/status/:referencia", handle(verificarStatusPagamento));
routes.post("/webhook/mercadopago", handle(webhookMercadoPago));
routes.post(
  "/pedidos",
  (req, res, next) =>
    req.body.tipo_pedido === "comer no local" ? verificarToken(req, res, next) : next(),
  handle(postPedidos),
);

routes.use(verificarToken);
routes.post("/itempedido", handle(postItemPedido));
routes.delete("/delete/itempedido", handle(deleteItemPedido));
routes.get("/itempedido", handle(getItemPedidoByPedido));
routes.get(["/pedidos", "/pedidos/CEP", "/pedidos/mesa", "/pedidos/delivery"], handle(getPedidos));
routes.post("/pedidos/data", handle(getPedidos));
routes.patch("/pedidos/:id/status", handle(updatePedidos));
routes.post("/estoque", handle(postEstoque));
routes.get("/estoque", handle(getEstoque));
routes.put("/estoque/update", handle(updateEstoque));
routes.delete("/estoque/delete", handle(deleteEstoque));

routes.use(administrador);
routes.post("/lanches", handle(postLanches));
routes.put("/lanches/update", handle(updateLanches));
routes.delete("/lanches/delete", handle(deleteLanches));
routes.post("/cadastro", handle(postCadastro));
routes.get("/usuarios", handle(listarTodosFuncionarios));
routes.put("/usuarios/update", handle(updateUsuario));
routes.delete("/delete/usuario", handle(deleteLogin));
routes.delete("/pedidos/delete", handle(deletePedidos));

export default routes;
