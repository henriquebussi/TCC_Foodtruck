import http from "./http";

export const getLanches = () => http.get("/lanches");
export const postLanches = (item) => http.post("/lanches", item);
export const updateLanches = (item) => http.put("/lanches/update", item);
export const deleteLanches = (id) => http.delete("/lanches/delete", { data: { id } });

export const postLogin = (login) => http.post("/login", login);
export const postCadastro = (user) => http.post("/cadastro", user);
export const getUsuario = () => http.get("/usuarios");
export const updateUsuario = (user) => http.put("/usuarios/update", user);
export const deleteLogin = (id) => http.delete("/delete/usuario", { data: { id } });

export const getEstoque = () => http.get("/estoque");
export const postEstoque = (item) => http.post("/estoque", item);
export const updateEstoque = (item) => http.put("/estoque/update", item);
export const deleteEstoque = (id) => http.delete("/estoque/delete", { data: { id } });

export const postPedidos = (pedido) => http.post("/pedidos", pedido);
export const getPedidosAtivos = () => http.get("/pedidos?ativos=1");
export const getPedidosByDate = (filtro, data) => http.post("/pedidos/data", { filtro, data });
export const mudarStatus = (id, Status) => http.patch(`/pedidos/${id}/status`, { Status });
export const postItemPedido = (item) => http.post("/itempedido", item);
export const deleteItemPedido = (id) =>
  http.delete("/delete/itempedido", { data: { id, unidade: true } });
export const getPagamento = () => http.get("/pagamento");
export const verificarStatusPagamento = (ref) =>
  http.get("/pagamento/status/" + encodeURIComponent(ref));
