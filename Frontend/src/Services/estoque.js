export const ESTOQUE_BAIXO = 10;
export const DIAS_ALERTA_VALIDADE = 3;

// Dia corrente em São Paulo no formato AAAA-MM-DD, o mesmo usado pela API de estoque.
export function hojeSP(agora = new Date()) {
  return agora.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}

export function diasParaVencer(validade, hoje = hojeSP()) {
  return Math.round((Date.parse(validade + "T00:00:00Z") - Date.parse(hoje + "T00:00:00Z")) / 86400000);
}

export function alertasEstoque(item, hoje = hojeSP()) {
  const alertas = [];
  const dias = diasParaVencer(item.data_entrada, hoje);
  if (dias < 0) {
    alertas.push({
      tipo: "vencido",
      texto: dias === -1 ? "Vencido ontem" : `Vencido há ${-dias} dias`,
    });
  } else if (dias <= DIAS_ALERTA_VALIDADE) {
    const texto = dias === 0 ? "Vence hoje" : dias === 1 ? "Vence amanhã" : `Vence em ${dias} dias`;
    alertas.push({ tipo: "vencendo", texto });
  }
  if (item.quantidade === 0) alertas.push({ tipo: "zerado", texto: "Sem estoque" });
  else if (item.quantidade <= ESTOQUE_BAIXO)
    alertas.push({ tipo: "baixo", texto: `Estoque baixo (${item.quantidade})` });
  return alertas;
}
