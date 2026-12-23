import { preco, categorias } from "../../Services/formatacao";
import "../TelasClientesCss/Cardapio.css";
import imginconlanche from "../../assets/confiralancamentos/iconlanche.jpg";
import imginconbebidas from "../../assets/confiralancamentos/iconbebidas.jpg";
import imginconacompanhamento from "../../assets/confiralancamentos/iconacompanhamentos.jpg";
import imgconfira from "../../assets/confiralancamentos/confiralancamentos.jpg";
import carrinho from "../../assets/cardapio/shopping-cart.svg";
import { useState, useEffect, useRef } from "react";
import Modal from "@mui/material/Modal";
import Box from "@mui/material/Box";
import { useNavigate } from "react-router-dom";
import { getLanches } from "../../Services/api";
import Navbar from "../../components/NavBar/navbar";

import { adicionar } from "../../Services/carrinho";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "min(92vw, 480px)",
  maxHeight: "90dvh",
  height: "auto",
  bgcolor: "#FFBA21",
  border: "2px solid #000",
  boxShadow: 24,
  p: "1.5vw",
  backdropFilter: "blur(10px)",
  borderRadius: "1.5vw",
  overflowY: "auto",
};

const backdropStyle = {
  backdropFilter: "blur(10px)",
  backgroundColor: "rgba(0, 0, 0, 0.5)",
};

function Cardapio() {
  const [activeFilter, setActiveFilter] = useState("tudo");
  const [lanches, setLanches] = useState([]);
  const [aviso, setAviso] = useState("Carregando cardápio…");
  const [open, setOpen] = useState(false);
  const [selectedLanche, setSelectedLanche] = useState(null);
  const navigate = useNavigate();
  const [obs, setObs] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState(null);
  const cardapioRef = useRef(null);

  const handleObs = (event) => {
    setObs(event.target.value);
  };

  const handleOpen = (lanche) => {
    setObs("");
    setSelectedLanche(lanche);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setQuantity(1);
  };

  useEffect(() => {
    const fetchLanches = async () => {
      try {
        const data = await getLanches();
        setLanches(data);
        setAviso(data.length ? "" : "Nenhum produto cadastrado.");
      } catch {
        setAviso("Não foi possível carregar o cardápio. Tente novamente.");
      }
    };
    fetchLanches();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleAddToCart = () => {
    if (!selectedLanche) return;
    if (!adicionar(selectedLanche, quantity, obs.trim())) {
      alert("Limite de 99 unidades por item.");
      return;
    }
    setToast({ nome: selectedLanche.nome, quantidade: quantity });
    handleClose();
  };

  const handleFilterClick = (filterType) => {
    setActiveFilter(filterType);
  };

  const lancamentos = lanches
    .filter((item) => item.disponibilidade === "disponível")
    .slice(-3)
    .reverse();

  const handleScrollAndFilter = (filterType) => {
    setActiveFilter(filterType);

    setTimeout(() => {
      cardapioRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="cardapio">
      <Navbar />
      <div className="confira-lancamentos">
        <div className="confira-img">
          <img src={imgconfira} alt="lanche ilustrativo" />
        </div>
        <div className="confira-texto">
          <h1 className="confira-titulo">
            <span className="confira-highlight">Confira</span> os Lançamentos
          </h1>
          <div className="confira-subtexto">
            Experimente nossos novos lançamentos e descubra sabores incríveis.
          </div>
          <div className="incos">
            <div className="incons-lanche" onClick={() => handleScrollAndFilter("hamburguer")}>
              <img src={imginconlanche} alt="icone-lanche" />
              <p>Lanches</p>
            </div>
            <div className="incons-lanche" onClick={() => handleScrollAndFilter("bebida")}>
              <img src={imginconbebidas} alt="icone-bebidas" />
              <p>Bebidas</p>
            </div>
            <div className="incons-lanche" onClick={() => handleScrollAndFilter("porcao")}>
              <img src={imginconacompanhamento} alt="icone-acompanhamentos" />
              <p>Porções</p>
            </div>
          </div>
        </div>
      </div>

      {aviso && (
        <p role="status" style={{ color: "white" }}>
          {aviso}
        </p>
      )}
      {lancamentos.length > 0 && (
        <div className="lancamentos">
          <h1 className="lancamento-titulo">
            <span className="lancamentos-highlight">Lançamentos</span>
          </h1>
          <div className="lancamento-produtos">
            {lancamentos.map((lanche, index) => (
              <button
                key={lanche.id}
                onClick={() => handleOpen(lanche)}
                className={`produtos0${index + 1}`}
              >
                <div>
                  <p className="lancamentoNome">{lanche.nome}</p>
                  <img src={lanche.imagem} className="lancamentoImg" alt={`produto0${index + 1}`} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="cardapio-pedidos" ref={cardapioRef}>
        <h1 className="cardapio-titulo">
          <span className="cardapio-highlight">Cardápio</span>
        </h1>

        <div className="opcoes">
          {Object.keys(categorias).map((tipo) => (
            <button
              key={tipo}
              className={`botao${tipo} ${activeFilter === tipo ? "active" : ""}`}
              onClick={() => handleFilterClick(tipo)}
            >
              {categorias[tipo]}
            </button>
          ))}
        </div>

        <div className="cardapio-opcoes">
          <div className="lanches">
            {lanches
              .filter((lanche) => activeFilter === "tudo" || lanche.tipo === activeFilter)
              .map((lanche) => {
                const isIndisponivel = lanche.disponibilidade !== "disponível";
                return (
                  <div key={lanche.id} className={`food_body ${isIndisponivel ? "indisponivel" : ""}`}>
                    <button
                      onClick={() => !isIndisponivel && handleOpen(lanche)}
                      className="food_button"
                      disabled={isIndisponivel}
                    >
                      <div className="image_div">
                        <img src={lanche.imagem} alt={lanche.nome} className="image-lanches-cardapio" />
                        {isIndisponivel && <div className="overlay-indisponivel">Indisponível</div>}
                      </div>
                      <div className="food_text">
                        <h2 className="nome_comida">{lanche.nome}</h2>
                        <p className="descricao">{lanche.descricao}</p>
                        <div className="preco">{preco(lanche.preco)}</div>
                      </div>
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {selectedLanche && (
        <Modal
          open={open}
          onClose={handleClose}
          aria-label={selectedLanche.nome}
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
                  color: "#000",
                  fontWeight: "bold",
                  marginBottom: "0.5rem",
                }}
              >
                ×
              </button>
            </div>
            <img src={selectedLanche.imagem} className="image-lanche-modal" alt="" />
            <div className="modal_body">
              <div className="title_modal">{selectedLanche.nome}</div>
              <div className="description_modal">{selectedLanche.descricao}</div>
              <div className="quantity_modal">
                <div className="increase_button">
                  <button className="button_add" onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                    -
                  </button>
                  <div className="quantity_number">{quantity}</div>
                  <button className="button_sub" onClick={() => setQuantity(Math.min(99, quantity + 1))}>
                    +
                  </button>
                </div>
                <div className="price_modal">
                  <div className="preco_modal">{preco(selectedLanche.preco)}</div>
                  <div className="total_modal">Subtotal: {preco(selectedLanche.preco * quantity)}</div>
                </div>
              </div>
              <div className="bottom_modal">
                <textarea
                  className="obs"
                  placeholder="Alguma Observação:"
                  maxLength={255}
                  value={obs}
                  onChange={handleObs}
                />
                <button className="carrinho" onClick={handleAddToCart}>
                  Adicionar ao carrinho
                  <img className="carrinho-modal" src={carrinho} alt="" />
                </button>
              </div>
            </div>
          </Box>
        </Modal>
      )}
      {toast && (
        <div className="toast-carrinho" role="status">
          <span>
            {toast.quantidade}× {toast.nome} adicionado ao carrinho
          </span>
          <button onClick={() => navigate("/carrinho")}>Ver carrinho</button>
        </div>
      )}
    </div>
  );
}

export default Cardapio;
