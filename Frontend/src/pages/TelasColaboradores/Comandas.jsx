import {
  preco,
  categorias,
  formatarTelefone,
  minutosDesde,
  tempoDecorrido,
} from "../../Services/formatacao";
import "../TelasColaboradoresCss/Comandas.css";
import { useState, useEffect, useRef } from "react";
import {
  getLanches,
  getPedidosAtivos,
  postPedidos,
  mudarStatus,
  postItemPedido,
  deleteItemPedido,
} from "../../Services/api";
import Modal from "@mui/material/Modal";
import Box from "@mui/material/Box";
import Navbar from "../../components/NavBar/navbar.jsx";

const estilo = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "min(92vw,960px)",
  bgcolor: "#141c1e",
  color: "white",
  borderRadius: "12px",
  p: 3,
  maxHeight: "90dvh",
  overflowY: "auto",
};

const INTERVALO_ATUALIZACAO = 15000;
const MINUTOS_ATRASO = 20;

function apitar() {
  try {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    const ctx = new Contexto();
    [0, 0.3].forEach((atraso) => {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      osc.frequency.value = 880;
      ganho.gain.value = 0.2;
      osc.connect(ganho);
      ganho.connect(ctx.destination);
      osc.start(ctx.currentTime + atraso);
      osc.stop(ctx.currentTime + atraso + 0.2);
    });
    setTimeout(() => ctx.close(), 800);
  } catch {
    // Sem áudio disponível, o aviso visual continua funcionando.
  }
}

export default function Comandas() {
  const [lanches, setLanches] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [selecao, setSelecao] = useState(null);
  const [filtro, setFiltro] = useState("tudo");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [pagamento, setPagamento] = useState("Dinheiro");
  const [observacao, setObservacao] = useState("");
  const [novos, setNovos] = useState([]);
  const [som, setSom] = useState(() => localStorage.getItem("som_comandas") !== "off");
  const [agora, setAgora] = useState(Date.now());
  const [atualizadoEm, setAtualizadoEm] = useState("");
  const vistos = useRef(null);
  const ocupadoRef = useRef(false);
  const somRef = useRef(som);
  ocupadoRef.current = ocupado;
  somRef.current = som;

  // Compara a lista recebida com a anterior para avisar sobre novos pedidos online.
  function registrar(lista) {
    if (vistos.current) {
      const chegaram = lista
        .filter(
          (p) =>
            p.tipo_pedido === "delivery" && p.Status === "em preparação" && !vistos.current.has(p.ID),
        )
        .map((p) => p.ID);
      if (chegaram.length) {
        setNovos((anteriores) => [...new Set([...anteriores, ...chegaram])]);
        if (somRef.current) apitar();
      }
    }
    vistos.current = new Set(lista.map((p) => p.ID));
    setPedidos(lista);
    setAtualizadoEm(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
  }

  async function carregar() {
    const [catalogo, ativos] = await Promise.all([getLanches(), getPedidosAtivos()]);
    setLanches(catalogo);
    registrar(ativos.pedidos);
  }

  useEffect(() => {
    carregar().catch(() => setErro("Falha ao carregar as comandas. Atualize a lista."));
    const atualizar = setInterval(() => {
      if (ocupadoRef.current) return;
      getPedidosAtivos()
        .then(({ pedidos: lista }) => registrar(lista))
        .catch(() => {});
    }, INTERVALO_ATUALIZACAO);
    const relogio = setInterval(() => setAgora(Date.now()), 30000);
    return () => {
      clearInterval(atualizar);
      clearInterval(relogio);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const titulo = document.title;
    if (novos.length) document.title = `(${novos.length}) Novo pedido online!`;
    return () => {
      document.title = titulo;
    };
  }, [novos.length]);

  function alternarSom() {
    const ligado = !som;
    setSom(ligado);
    localStorage.setItem("som_comandas", ligado ? "on" : "off");
    if (ligado) apitar();
  }

  async function executar(acao) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      if (acao) await acao();
      await carregar();
    } catch (error) {
      setErro(error.response?.data?.error || "Não foi possível atualizar as comandas. Confira a lista.");
    } finally {
      setOcupado(false);
    }
  }

  const mesa = selecao?.mesa;
  const pedido = pedidos.find((p) => (mesa ? p.Mesa === mesa : p.ID === selecao?.id));
  const entregas = pedidos.filter((p) => p.tipo_pedido === "delivery");
  const atrasado = (p) =>
    p.Status === "em preparação" && minutosDesde(p.data_criacao, agora) >= MINUTOS_ATRASO;
  const rotuloPronto = pedido?.retirada ? "Pronto para retirada" : "Pronto para entrega";
  const editavel = mesa && (!pedido || pedido.Status === "em preparação");

  function abrir(selecao) {
    setFiltro("tudo");
    setPagamento("Dinheiro");
    setObservacao("");
    if (selecao.id) setNovos((anteriores) => anteriores.filter((n) => n !== selecao.id));
    setSelecao(selecao);
  }

  function adicionar(id, obs = observacao.trim()) {
    const item = { id_item_do_cardapio: id, quantidade: 1, observacao: obs || undefined };
    executar(() =>
      pedido
        ? postItemPedido({ ...item, id_pedido: pedido.ID })
        : postPedidos({
            Mesa: mesa,
            tipo_pedido: "comer no local",
            tipo_pagamento: pagamento,
            itens: [item],
          }),
    );
  }

  function finalizar(status) {
    if (status === "cancelado" && !window.confirm("Cancelar este pedido?")) return;
    executar(async () => {
      await mudarStatus(pedido.ID, status);
      setSelecao(null);
    });
  }

  return (
    <div className="comandas-container">
      <Navbar />
      <h1 className="titulo-comanda">Selecionar mesa</h1>
      {novos.length > 0 && (
        <div className="alerta-novos" role="alert">
          <strong>
            {novos.length === 1 ? "Novo pedido online!" : `${novos.length} novos pedidos online!`}
          </strong>
          <button onClick={() => setNovos([])}>Ok</button>
        </div>
      )}
      <div className="botoes-mesas">
        {[1, 2, 3, 4, 5, 6].map((numero) => {
          const aberta = pedidos.find((p) => p.Mesa === numero);
          return (
            <button
              className={"botao-mesa" + (aberta && atrasado(aberta) ? " atrasado" : "")}
              key={numero}
              onClick={() => abrir({ mesa: numero })}
            >
              Mesa {numero}
              {aberta && ` • aberta há ${tempoDecorrido(aberta.data_criacao, agora)}`}
            </button>
          );
        })}
      </div>
      <h2 className="titulo-pedidos-delivery">Pedidos online (entrega e retirada)</h2>
      <div className="botoes-pedidos">
        {!entregas.length && <p>Sem pedidos online em aberto.</p>}
        {entregas.map((p) => (
          <button
            key={p.ID}
            className={
              "botao-pedido" + (novos.includes(p.ID) ? " novo" : "") + (atrasado(p) ? " atrasado" : "")
            }
            onClick={() => abrir({ id: p.ID })}
          >
            #{p.ID} • {p.nome_cliente}
            <br />
            {p.retirada ? "Retirada" : "Entrega"} • {p.Status}
            <br />
            ⏱ {tempoDecorrido(p.data_criacao, agora)}
          </button>
        ))}
      </div>
      <div className="barra-atualizacao">
        <button className="botao-mesa" disabled={ocupado} onClick={() => executar()}>
          Atualizar lista
        </button>
        <button className="botao-mesa" onClick={alternarSom} aria-pressed={som}>
          {som ? "🔔 Som ligado" : "🔕 Som desligado"}
        </button>
        <small>
          Atualiza sozinha a cada 15 s{atualizadoEm && ` • última às ${atualizadoEm}`}
        </small>
      </div>
      {!selecao && erro && <p role="alert">{erro}</p>}
      <Modal className="modal-comanda" open={!!selecao} onClose={() => setSelecao(null)}>
        <Box sx={estilo}>
          <button className="fechar-comanda" aria-label="Fechar" onClick={() => setSelecao(null)}>
            ×
          </button>
          <h2>{mesa ? "Comanda da mesa " + mesa : "Pedido #" + pedido?.ID}</h2>
          {erro && <p role="alert">{erro}</p>}
          {pedido ? (
            <>
              <p>
                {pedido.Status} • {pedido.tipo_pagamento} • há {tempoDecorrido(pedido.data_criacao, agora)}
              </p>
              {!mesa && (
                <>
                  <p>
                    {pedido.nome_cliente}
                    {pedido.telefone && (
                      <>
                        {" "}
                        • <a href={`tel:${pedido.telefone}`}>{formatarTelefone(pedido.telefone)}</a>
                      </>
                    )}
                  </p>
                  {pedido.retirada ? (
                    <p>
                      <strong>Retirada no balcão</strong>
                    </p>
                  ) : (
                    <p>
                      {pedido.rua}, {pedido.Numero} {pedido.Complemento} • {pedido.bairro},{" "}
                      {pedido.cidade} • CEP {pedido.CEP}
                    </p>
                  )}
                  {pedido.troco_para && (
                    <p>
                      Troco para {preco(pedido.troco_para)} — levar{" "}
                      <strong>{preco(Number(pedido.troco_para) - Number(pedido.Total))}</strong>
                    </p>
                  )}
                </>
              )}
              <div className="comanda-body">
                <div className="itens-comanda">
                  {pedido.itens.map((item) => {
                    const produto = lanches.find((l) => l.id === item.id_item_do_cardapio);
                    return (
                      <div className="item-comanda" key={item.id}>
                        <span>
                          {item.quantidade} × {produto?.nome || "Produto removido"}{" "}
                          {item.observacao && " • " + item.observacao}
                        </span>
                        <span>{preco(item.subtotal)}</span>
                        {editavel && (
                          <div className="botoes-acoes">
                            <button
                              disabled={ocupado}
                              onClick={() => executar(() => deleteItemPedido(item.id))}
                            >
                              −
                            </button>
                            <button
                              disabled={ocupado || produto?.disponibilidade !== "disponível"}
                              onClick={() => adicionar(produto.id, item.observacao || "")}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <strong>Total {preco(pedido.Total)}</strong>
                </div>
              </div>
              <div className="acoes-comanda">
                {!mesa && pedido.Status === "em preparação" && (
                  <button
                    className="botao-concluir"
                    disabled={ocupado}
                    onClick={() => finalizar("pronto para entrega")}
                  >
                    {rotuloPronto}
                  </button>
                )}
                <button
                  className="botao-concluir"
                  disabled={ocupado}
                  onClick={() => finalizar("entregue")}
                >
                  Concluir pedido
                </button>
                {(mesa || pedido.tipo_pagamento === "Dinheiro") && (
                  <button
                    className="botao-remover"
                    disabled={ocupado}
                    onClick={() => finalizar("cancelado")}
                  >
                    Cancelar pedido
                  </button>
                )}
              </div>
            </>
          ) : (
            <label>
              Pagamento da mesa{" "}
              <select value={pagamento} onChange={(event) => setPagamento(event.target.value)}>
                {["Dinheiro", "Cartão", "PIX"].map((tipo) => (
                  <option key={tipo}>{tipo}</option>
                ))}
              </select>
            </label>
          )}
          {editavel && (
            <div className="comanda-body">
              <h3>Adicionar à mesa</h3>
              <input
                className="obs-comanda"
                placeholder="Observação do próximo item (ex.: sem cebola, bem passado)"
                maxLength={255}
                value={observacao}
                onChange={(event) => setObservacao(event.target.value)}
              />
              <div className="opcoes-comandas">
                {Object.keys(categorias).map((tipo) => (
                  <button
                    key={tipo}
                    className={filtro === tipo ? "active" : ""}
                    onClick={() => setFiltro(tipo)}
                  >
                    {categorias[tipo]}
                  </button>
                ))}
              </div>
              <div className="itens-comanda">
                {lanches
                  .filter((item) => filtro === "tudo" || item.tipo === filtro)
                  .map((item) => (
                    <div key={item.id} className="item-comanda">
                      <img src={item.imagem} className="img-lanche" alt="" />
                      <span>
                        {item.nome} • {preco(item.preco)}
                      </span>
                      <button
                        className="button-add-comanda"
                        disabled={ocupado || item.disponibilidade !== "disponível"}
                        onClick={() => adicionar(item.id)}
                      >
                        {item.disponibilidade === "disponível" ? "Adicionar" : "Indisponível"}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </Box>
      </Modal>
    </div>
  );
}
