import database from "./config/database.js";
import "./models/Estoque.js";
import "./models/ItemCardapio.js";
import Pedidos from "./models/Pedidos.js";

export async function initialize() {
  await database.sync();
  // Instalações anteriores não armazenavam o endereço completo nem a referência do pagamento.
  const query = database.getQueryInterface();
  const columns = await query.describeTable("pedidos");
  for (const column of ["rua", "bairro", "cidade", "referencia", "telefone", "retirada", "troco_para"]) {
    if (!columns[column]) await query.addColumn("pedidos", column, Pedidos.rawAttributes[column]);
  }
  if (!columns.Status.type.includes("aguardando pagamento")) {
    await query.changeColumn("pedidos", "Status", Pedidos.rawAttributes.Status);
  }
}
