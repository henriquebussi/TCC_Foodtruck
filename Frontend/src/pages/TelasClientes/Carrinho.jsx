import { Link } from "react-router-dom";
import { preco, formatarTelefone } from "../../Services/formatacao";
import "../TelasClientesCss/Carrinho.css";
import { useState, useEffect } from "react";
import Modal from "@mui/material/Modal";
import Box from "@mui/material/Box";
import carrinho from "../../assets/cardapio/shopping-cart.svg";
import { lerCarrinho, notificarCarrinho } from "../../Services/carrinho";
import { getLanches, postPedidos, getPagamento } from "../../Services/api";
import axios from "axios";
import Navbar from "../../components/NavBar/navbar.jsx";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  height: "auto",
  width: "min(94vw, 540px)",
  maxHeight: "92dvh",
  overflowY: "auto",
  bgcolor: "#B42625",
  border: "2px solid #000",
  boxShadow: 0,
  p: 4,
  backdropFilter: "blur(10px)",
  borderRadius: "2rem",
};

const backdropStyle = {
  backdropFilter: "blur(10px)",
  backgroundColor: "rgba(0, 0, 0, 0.5)",
};

function Carrinho() {
  const [items, setItems] = useState(lerCarrinho);
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(false);
  const [pagamento, setPagamento] = useState("Dinheiro");
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [aviso, setAviso] = useState("");
  const [retirada, setRetirada] = useState(false);
  const [troco, setTroco] = useState("");
  const [endereco, setEndereco] = useState({
    telefone: "",
    cep: "",
    rua: "",
    numero: "",
    bairro: "",
    cidade: "",
    complemento: "",
    nome_cliente: "",
  });

  useEffect(() => {
    let ativo = true;
    getPagamento()
      .then((data) => setOnline(data.online))
      .catch(() => setOnline(false));
    getLanches()
      .then((catalogo) => {
        if (!ativo) return;
        setItems((prev) =>
          prev.map((item) => {
            const atual = catalogo.find((produto) => produto.id === item.id);
            return atual ? { ...item, ...atual } : { ...item, disponibilidade: "indisponível" };
          }),
        );
        setPronto(true);
      })
      .catch(() => setAviso("Falha ao consultar preços. Recarregue a página."));
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("carrinho", JSON.stringify(items));
    notificarCarrinho();
  }, [items]);

  const precoTotal = () =>
    (items.reduce((sum, item) => sum + Math.round(item.preco * 100) * item.quantidade, 0) / 100).toFixed(
      2,
    );
  const alterar = (index, delta) =>
    setItems((prev) =>
      prev
        .map((item, i) =>
          i === index ? { ...item, quantidade: Math.min(99, item.quantidade + delta) } : item,
        )
        .filter((item) => item.quantidade > 0),
    );

  const handleClose = () => {
    if (!enviando) setOpen(false);
  };
  const handleEnderecoChange = ({ target: { name, value } }) => {
    if (name === "telefone") {
      setEndereco((prev) => ({ ...prev, telefone: value.replace(/\D/g, "").slice(0, 11) }));
      return;
    }
    if (name !== "cep") {
      setEndereco((prev) => ({ ...prev, [name]: value }));
      return;
    }
    const cep = value.replace(/[^0-9]/g, "").slice(0, 8);
    setEndereco((prev) => ({ ...prev, cep, rua: "", bairro: "", cidade: "" }));
    if (cep.length === 8) {
      axios
        .get(`https://viacep.com.br/ws/${cep}/json/`, { timeout: 4000 })
        .then(({ data }) =>
          setEndereco((prev) =>
            prev.cep !== cep || data.erro
              ? prev
              : {
                  ...prev,
                  rua: prev.rua || data.logradouro || "",
                  bairro: prev.bairro || data.bairro || "",
                  cidade: prev.cidade || data.localidade || "",
                },
          ),
        )
        .catch(() => {}); // O endereço também pode ser preenchido manualmente.
    }
  };

  const handleProcessarPagamento = async (event) => {
    event.preventDefault();
    if (enviando) return;
    const valorTroco = pagamento === "Dinheiro" ? troco.trim().replace(",", ".") : "";
    if (valorTroco && !(Number(valorTroco) >= Number(precoTotal()))) {
      alert("O valor para troco deve ser maior ou igual ao total do pedido.");
      return;
    }
    setEnviando(true);
    try {
      const { pedido, init_point } = await postPedidos({
        tipo_pedido: "delivery",
        retirada,
        tipo_pagamento: pagamento,
        nome_cliente: endereco.nome_cliente,
        telefone: endereco.telefone,
        troco_para: valorTroco || undefined,
        ...(retirada
          ? {}
          : {
              CEP: endereco.cep,
              Numero: endereco.numero,
              Complemento: endereco.complemento.trim(),
              rua: endereco.rua,
              bairro: endereco.bairro,
              cidade: endereco.cidade,
            }),
        Total: precoTotal(),
        itens: items.map(({ id, quantidade, observacao }) => ({
          id_item_do_cardapio: id,
          quantidade,
          observacao,
        })),
      });
      if (init_point) {
        sessionStorage.setItem(
          "checkout",
          JSON.stringify({ ref: pedido.referencia, itens: localStorage.getItem("carrinho") }),
        );
        window.location.assign(init_point);
        return;
      }
      setAviso(
        `Pedido #${pedido.ID} recebido! Pague ${preco(pedido.Total)} ${
          retirada ? "na retirada. Avisaremos pelo telefone quando estiver pronto" : "na entrega"
        }.`,
      );
      setItems([]);
      setOpen(false);
    } catch (error) {
      alert(error.response?.data?.error || "Não foi possível concluir o pedido.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="carrinho-container">
      <Navbar />
      <div className="carrinho-titulo">
        <img className="icon-carrinho" src={carrinho} alt="icon-carrinho" />
        <span className="titulo-carrinho">Carrinho</span>
      </div>
      {aviso && (
        <p className="aviso-carrinho" role="status">
          {aviso}
        </p>
      )}
      <div className="carrinho_body">
        <div className="pedidos_container">
          {items.length === 0 ? (
            <div className="mensagem-vazia">
              <h2>Seu carrinho está vazio!</h2>
              <a href="/">Adicione itens deliciosos ao seu pedido e aproveite!</a>
            </div>
          ) : (
            <>
              {items.map((lanche, index) => (
                <div key={index} className="pedidos_lista">
                  <div className="corpo_pedido">
                    <img src={lanche.imagem} className="img_lanche" alt={`produto0${index + 1}`} />
                    <div className="food_text_carrinho">
                      <h1 className="nome_lanche_carrinho">{lanche.nome}</h1>
                      <p className="descricao_lanche_carrinho">
                        {lanche.descricao}
                        {lanche.observacao && <strong> • {lanche.observacao}</strong>}
                        {lanche.disponibilidade !== "disponível" && (
                          <strong> • Indisponível. Remova este item.</strong>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="jogar-pro-ladinho">
                    <div className="preco-remover-carrinho">
                      <div className="preco-total-carrinho">
                        {preco(lanche.preco)}
                        <div className="preco-quantidade">
                          Total: {preco(lanche.preco * lanche.quantidade)}
                        </div>
                      </div>
                      <div className="botoes-acoes">
                        <button className="button-add-pedido" onClick={() => alterar(index, 1)}>
                          +
                        </button>
                        <span className="quantidade-item">{lanche.quantidade}</span>
                        <button className="button-remover-pedido" onClick={() => alterar(index, -1)}>
                          -
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <div className="total-compra">
                <h2>Total: {preco(precoTotal())}</h2>
              </div>
            </>
          )}
        </div>
      </div>
      <div>
        {items.length > 0 && ( // Exibe o botão apenas se houver itens no carrinho
          <div className="finalizar-pedido">
            <button
              className="pedido-finalizado"
              onClick={() => setOpen(true)}
              disabled={!pronto || items.some((item) => item.disponibilidade !== "disponível")}
            >
              Finalizar Pedido
            </button>
            <Link to="/" className="continuar-comprando">
              ← Continuar comprando
            </Link>
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={handleClose}
        aria-label="Finalizar pedido"
        BackdropProps={{
          style: backdropStyle,
        }}
      >
        <Box sx={style}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              onClick={handleClose}
              style={{
                background: "transparent",
                border: "none",
                fontSize: "1.8rem",
                cursor: "pointer",
                color: "#fff",
                fontWeight: "bold",
                marginBottom: "0.5rem",
              }}
            >
              ×
            </button>
          </div>
          <form className="modal-finalizar-pedido" onSubmit={handleProcessarPagamento}>
            <label className="titulo-endereco">
              Nome do cliente
              <input
                name="nome_cliente"
                className="input-modal"
                maxLength={50}
                required
                value={endereco.nome_cliente}
                onChange={handleEnderecoChange}
              />
            </label>
            <label className="titulo-endereco">
              Telefone / WhatsApp
              <input
                name="telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="input-modal"
                placeholder="(47) 99999-9999"
                required
                pattern="\(\d{2}\) \d{4,5}-\d{4}"
                title="Informe o DDD e o número, por exemplo (47) 99999-9999"
                value={formatarTelefone(endereco.telefone)}
                onChange={handleEnderecoChange}
              />
            </label>
            <div className="radio-group" role="radiogroup" aria-label="Como receber o pedido">
              {[
                [false, "Entrega"],
                [true, "Retirada no balcão"],
              ].map(([valor, rotulo]) => (
                <label className="radio-label" key={rotulo}>
                  <input
                    type="radio"
                    name="modo"
                    checked={retirada === valor}
                    onChange={() => setRetirada(valor)}
                  />
                  {rotulo}
                </label>
              ))}
            </div>
            <div className="div-endereco">
              {!retirada && (
                <div className="endereco">
                  <h2 className="titulo-endereco">Endereço de entrega</h2>
                  {[
                    [
                      ["cep", "CEP", 9],
                      ["cidade", "Cidade", 80],
                    ],
                    [
                      ["rua", "Rua", 120],
                      ["numero", "Número", 9],
                    ],
                    [
                      ["bairro", "Bairro", 80],
                      ["complemento", "Complemento", 50],
                    ],
                  ].map((linha) => (
                    <div className="linha-endereco" key={linha[0][0]}>
                      {linha.map(([name, label, max]) => (
                        <input
                          key={name}
                          name={name}
                          aria-label={label}
                          className="input_switch"
                          placeholder={label}
                          value={endereco[name]}
                          onChange={handleEnderecoChange}
                          required={name !== "complemento"}
                          maxLength={max}
                          inputMode={["numero", "cep"].includes(name) ? "numeric" : "text"}
                          pattern={name === "cep" ? "[0-9]{8}" : name === "numero" ? "[0-9]+" : undefined}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}
              <div>
                <h2 className="titulo-endereco">Forma de pagamento</h2>
                <div className="radio-group">
                  {(online ? ["PIX", "Cartão", "Dinheiro"] : ["Dinheiro"]).map((metodo) => (
                    <label className="radio-label" key={metodo}>
                      <input
                        type="radio"
                        name="pagamento"
                        checked={pagamento === metodo}
                        onChange={() => setPagamento(metodo)}
                      />
                      {metodo === "Dinheiro" ? (retirada ? "Dinheiro no balcão" : "Dinheiro na entrega") : metodo}
                    </label>
                  ))}
                </div>
                {pagamento === "Dinheiro" && (
                  <label className="titulo-endereco campo-troco">
                    Troco para quanto? (opcional)
                    <input
                      name="troco"
                      className="input-modal"
                      inputMode="decimal"
                      placeholder={"Ex.: " + Math.ceil(Number(precoTotal()) / 10) * 10 + ",00"}
                      pattern="\d{1,7}([.,]\d{1,2})?"
                      title="Informe um valor em reais, por exemplo 50 ou 50,00"
                      value={troco}
                      onChange={(event) => setTroco(event.target.value)}
                    />
                  </label>
                )}
              </div>
              <button className="finalizar-compra" disabled={enviando}>
                {enviando ? "Enviando…" : "Confirmar pedido • " + preco(precoTotal())}
              </button>
            </div>
          </form>
        </Box>
      </Modal>
    </div>
  );
}

export default Carrinho;
