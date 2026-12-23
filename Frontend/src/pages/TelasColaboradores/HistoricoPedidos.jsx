import { preco } from "../../Services/formatacao";
import { useState, useEffect, useMemo } from "react";
import "../TelasColaboradoresCss/HistoricoPedidos.css";
import { getPedidosByDate, getLanches } from "../../Services/api";
import Navbar from "../../components/NavBar/navbar.jsx";

const HistoricoPedidos = () => {
  const [filtro, setFiltro] = useState("");
  const [mostrarPedidos, setMostrarPedidos] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState("");
  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState("");
  const valorTotal =
    pedidos
      .filter((p) => p.Status === "entregue")
      .reduce((s, p) => s + Math.round(Number(p.Total) * 100), 0) / 100;
  const [lanches, setLanches] = useState({});
  const [statusFiltro, setStatusFiltro] = useState("todos");

  useEffect(() => {
    const fetchLanches = async () => {
      try {
        const response = await getLanches();
        const lanchesMap = {};
        response.forEach((lanche) => {
          lanchesMap[lanche.id] = lanche.nome;
        });
        setLanches(lanchesMap);
      } catch (error) {
        console.error("Erro ao buscar lanches:", error);
      }
    };

    fetchLanches();
  }, []);

  const filtrados = useMemo(
    () =>
      pedidos.filter((p) => {
        if (statusFiltro === "todos") return true;
        if (statusFiltro === "andamento") return !["entregue", "cancelado"].includes(p.Status);
        return p.Status === statusFiltro;
      }),
    [pedidos, statusFiltro],
  );

  const resumo = useMemo(() => {
    const entregues = pedidos.filter((p) => p.Status === "entregue");
    const porPagamento = {};
    const porItem = {};
    let totalCentavos = 0;
    for (const p of entregues) {
      const centavos = Math.round(Number(p.Total) * 100);
      totalCentavos += centavos;
      const forma = p.tipo_pagamento || "Não informado";
      porPagamento[forma] = (porPagamento[forma] || 0) + centavos;
      for (const item of p.itens || []) {
        const nome = lanches[item.id_item_do_cardapio] || `Item ${item.id_item_do_cardapio}`;
        porItem[nome] = (porItem[nome] || 0) + item.quantidade;
      }
    }
    return {
      entregues: entregues.length,
      cancelados: pedidos.filter((p) => p.Status === "cancelado").length,
      andamento: pedidos.filter((p) => !["entregue", "cancelado"].includes(p.Status)).length,
      ticket: entregues.length ? totalCentavos / entregues.length / 100 : 0,
      porPagamento: Object.entries(porPagamento).sort((a, b) => b[1] - a[1]),
      maisVendidos: Object.entries(porItem)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    };
  }, [pedidos, lanches]);

  const exportarCsv = () => {
    const celula = (valor) => `"${String(valor ?? "").replaceAll('"', '""')}"`;
    const linhas = [["Pedido", "Data e hora", "Tipo", "Cliente", "Status", "Pagamento", "Total"]];
    for (const p of filtrados) {
      linhas.push([
        p.ID,
        formatarDataHora(p.data_criacao),
        p.tipo_pedido === "delivery" ? (p.retirada ? "Retirada" : "Delivery") : `Mesa ${p.Mesa ?? ""}`,
        p.nome_cliente,
        p.Status,
        p.tipo_pagamento,
        String(p.Total).replace(".", ","),
      ]);
    }
    const csv = "\ufeff" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const formatarDataHora = (dataHora) => {
    const options = {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    return new Intl.DateTimeFormat("pt-BR", options).format(new Date(dataHora));
  };

  const FiltroClick = async (tipo, data = null) => {
    setFiltro(tipo);
    if (!data) setDataSelecionada("");
    setMostrarPedidos(false);

    setErro("");
    try {
      const response = await getPedidosByDate(tipo.toLowerCase(), data);
      setPedidos(response.pedidos);
      setMostrarPedidos(true);
    } catch {
      setErro("Não foi possível consultar o histórico.");
    }
  };

  const handleDateChange = (e) => {
    const selectedDate = e.target.value;
    if (selectedDate) {
      setDataSelecionada(selectedDate);
      FiltroClick("data_especifica", selectedDate);
    }
  };

  return (
    <div className="historico-container">
      <Navbar />
      <h1 className="titulo">HISTÓRICO DE PEDIDOS</h1>
      <div className="filtro-container">
        <button className={filtro === "Hoje" ? "ativo" : ""} onClick={() => FiltroClick("Hoje")}>
          Hoje
        </button>
        <button className={filtro === "semana" ? "ativo" : ""} onClick={() => FiltroClick("semana")}>
          Últimos 7 dias
        </button>
        <button className={filtro === "mes" ? "ativo" : ""} onClick={() => FiltroClick("mes")}>
          Mês atual
        </button>
        <input
          type="date"
          className={filtro === "data_especifica" ? "ativo" : ""}
          value={dataSelecionada}
          onChange={handleDateChange}
        />
      </div>

      {erro && <p role="alert">{erro}</p>}
      {mostrarPedidos && (
        <div className="pedido-container">
          <p>NÚMERO DE PEDIDOS: {pedidos.length}</p>
          <p>TOTAL ENTREGUE: {preco(valorTotal)}</p>
          <section className="resumo-historico" aria-label="Resumo do período">
            <div className="resumo-bloco">
              <h3>Fechamento por pagamento</h3>
              {resumo.porPagamento.length === 0 && <p>Nenhuma venda entregue.</p>}
              {resumo.porPagamento.map(([forma, centavos]) => (
                <p key={forma}>
                  {forma}: <strong>{preco(centavos / 100)}</strong>
                </p>
              ))}
              <p>
                Ticket médio: <strong>{preco(resumo.ticket)}</strong>
              </p>
            </div>
            <div className="resumo-bloco">
              <h3>Situação dos pedidos</h3>
              <p>
                Entregues: <strong>{resumo.entregues}</strong>
              </p>
              <p>
                Cancelados: <strong>{resumo.cancelados}</strong>
              </p>
              <p>
                Em andamento: <strong>{resumo.andamento}</strong>
              </p>
            </div>
            <div className="resumo-bloco">
              <h3>Mais vendidos</h3>
              {resumo.maisVendidos.length === 0 && <p>Sem vendas entregues.</p>}
              {resumo.maisVendidos.map(([nome, quantidade]) => (
                <p key={nome}>
                  {nome}: <strong>{quantidade}x</strong>
                </p>
              ))}
            </div>
          </section>
          <div className="filtro-status">
            {[
              ["todos", "Todos"],
              ["entregue", "Entregues"],
              ["cancelado", "Cancelados"],
              ["andamento", "Em andamento"],
            ].map(([valor, rotulo]) => (
              <button
                key={valor}
                className={statusFiltro === valor ? "ativo" : ""}
                onClick={() => setStatusFiltro(valor)}
              >
                {rotulo}
              </button>
            ))}
            <button className="exportar" onClick={exportarCsv} disabled={!filtrados.length}>
              Exportar CSV
            </button>
          </div>
          {filtrados.length === 0 && <p>Nenhum pedido com este status.</p>}
          {filtrados.map((pedido) => (
            <div key={pedido.ID} className="pedido-card">
              <h2>
                {pedido.retirada
                  ? "RETIRADA NO BALCÃO"
                  : pedido.tipo_pedido === "delivery"
                    ? "PEDIDO CEP: " + pedido.CEP
                    : "PEDIDO MESA: " + (pedido.Mesa || "N/A")}
              </h2>
              <div className="itens">
                {pedido.itens?.length > 0 ? (
                  pedido.itens.map((item) => (
                    <div key={item.id} className="item">
                      <span>
                        {lanches[item.id_item_do_cardapio] || `Item ${item.id_item_do_cardapio}`}{" "}
                        {item.quantidade}x
                      </span>
                    </div>
                  ))
                ) : (
                  <p>Sem itens registrados</p>
                )}
              </div>
              <p>STATUS: {pedido.Status}</p>
              <p>CLIENTE: {pedido.nome_cliente?.toUpperCase() || "N/A"}</p>
              <p>DATA E HORA: {formatarDataHora(pedido.data_criacao)}</p>
              <p>VALOR TOTAL: {preco(pedido.Total)}</p>
              <p>FORMA DE PAGAMENTO: {pedido.tipo_pagamento}</p>
              <p className="consumo">
                {pedido.retirada ? "RETIRADA" : pedido.tipo_pedido === "delivery" ? "DELIVERY" : "NO LOCAL"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HistoricoPedidos;
