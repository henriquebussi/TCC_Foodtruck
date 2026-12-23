const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const preco = (valor) => reais.format(valor);

export const categorias = {
  hamburguer: "Hambúrguer",
  hotdog: "Hot dog",
  pastel: "Pastel",
  porcao: "Porção",
  bebida: "Bebida",
  outros: "Outros",
  tudo: "Tudo",
};

export function formatarTelefone(valor) {
  const d = String(valor ?? "")
    .replace(/\D/g, "")
    .slice(0, 11);
  if (d.length <= 2) return d;
  const fim = d.length > 10 ? 7 : 6;
  if (d.length <= fim) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, fim)}-${d.slice(fim)}`;
}

export function minutosDesde(data, agora = Date.now()) {
  const tempo = new Date(data).getTime();
  return Number.isNaN(tempo) ? 0 : Math.max(0, Math.floor((agora - tempo) / 60000));
}

export function tempoDecorrido(data, agora = Date.now()) {
  const min = minutosDesde(data, agora);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
  return `${Math.floor(min / 1440)}d ${Math.floor((min % 1440) / 60)}h`;
}
