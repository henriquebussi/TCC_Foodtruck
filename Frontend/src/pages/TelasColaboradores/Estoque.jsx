import { useState, useEffect } from "react";
import "../TelasColaboradoresCss/Estoque.css";
import Navbar from "../../components/NavBar/navbar.jsx";
import { alertasEstoque, hojeSP } from "../../Services/estoque";
import { getEstoque, postEstoque, updateEstoque, deleteEstoque } from "../../Services/api";

const Estoque = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [validade, setValidade] = useState("");
  const [estoque, setEstoque] = useState([]);
  const [nome, setNome] = useState("");
  const [quantidade, setQuantidade] = useState("");

  useEffect(() => {
    const fetchEstoque = async () => {
      try {
        const response = await getEstoque();
        setEstoque(response.itens || []);
      } catch (error) {
        console.error("Erro ao buscar itens do estoque:", error);
      }
    };
    fetchEstoque();
  }, []);

  const openModal = (ingredient = null) => {
    setSelectedIngredient(ingredient);
    setIsAdding(ingredient === null);
    setNome(ingredient ? ingredient.nome : "");
    setQuantidade(ingredient ? ingredient.quantidade : "");
    setValidade(ingredient ? ingredient.data_entrada : "");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedIngredient(null);
    setIsAdding(false);
    setNome("");
    setQuantidade("");
    setValidade("");
  };

  const handleSave = async () => {
    try {
      if (!validade || !nome.trim() || !Number.isInteger(quantidade) || quantidade < 0) {
        alert("Confira o nome, a quantidade e a validade.");
        return;
      }
      const dados = { nome, quantidade, data_entrada: validade };
      if (isAdding) await postEstoque(dados);
      else await updateEstoque({ ...dados, id: selectedIngredient.id });
      const response = await getEstoque();
      setEstoque(response.itens || []);
      closeModal();
    } catch (error) {
      console.error("Erro ao salvar ingrediente:", error);
      alert("Erro ao salvar ingrediente. Tente novamente.");
    }
  };

  const handleDelete = async (id) => {
    try {
      if (window.confirm("Tem certeza que deseja excluir este ingrediente?")) {
        await deleteEstoque(id);
        alert("Ingrediente excluído com sucesso!");
        const response = await getEstoque();
        setEstoque(response.itens || []);
      }
    } catch (error) {
      console.error("Erro ao excluir ingrediente:", error);
      alert("Erro ao excluir ingrediente. Tente novamente.");
    }
  };

  const hoje = hojeSP();
  const comAlertas = estoque.map((item) => ({ item, alertas: alertasEstoque(item, hoje) }));
  const contar = (tipo) =>
    comAlertas.filter(({ alertas }) => alertas.some((a) => a.tipo === tipo)).length;
  const resumo = [
    ["vencido", "vencido(s)"],
    ["vencendo", "vencendo em breve"],
    ["zerado", "sem estoque"],
    ["baixo", "com estoque baixo"],
  ].filter(([tipo]) => contar(tipo) > 0);

  return (
    <div className="estoque-container">
      <Navbar />
      <h1 className="estoque-titulo">
        GERENCIAMENTO DE <span>ESTOQUE</span>
      </h1>

      <p className="textobusque">BUSQUE INGREDIENTES :</p>

      <div className="pesquisa">
        <input
          type="text"
          placeholder="Digite um ingrediente:"
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
        />
        <button className="adicionar" onClick={() => openModal()}>
          {" "}
          <span>+</span>{" "}
        </button>
      </div>

      {resumo.length > 0 && (
        <div className="estoque-resumo" role="status">
          <strong>⚠ Atenção:</strong>{" "}
          {resumo.map(([tipo, texto]) => `${contar(tipo)} ${texto}`).join(" • ")}
        </div>
      )}

      {comAlertas
        .filter(({ item }) => item.nome.toLowerCase().includes(searchTerm))
        .map(({ item, alertas }) => (
          <div
            key={item.id}
            className={
              "card-container" +
              (alertas.some((a) => a.tipo === "vencido" || a.tipo === "zerado") ? " card-critico" : "")
            }
          >
            <h2 className="card-tittle">{item.nome.toUpperCase()}</h2>
            <div className="card-info">
              <span>QUANTIDADE: {item.quantidade}</span>
              <span>VALIDADE: {item.data_entrada.split("-").reverse().join("/")}</span>
            </div>
            {alertas.length > 0 && (
              <div className="selos-estoque">
                {alertas.map((alerta) => (
                  <span key={alerta.tipo} className={`selo-estoque ${alerta.tipo}`}>
                    {alerta.texto}
                  </span>
                ))}
              </div>
            )}
            <div className="botoesE">
              <button className="botaoeditar" onClick={() => openModal(item)}>
                Editar
              </button>
              <button className="botaoexcluir" onClick={() => handleDelete(item.id)}>
                Excluir
              </button>
            </div>
          </div>
        ))}

      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <h2 className="titulo-add-ingrediente">
              {isAdding
                ? "Adicionar Novo Ingrediente"
                : `Editar ${selectedIngredient?.nome.toUpperCase()}`}
            </h2>
            <label className="label-nome">Nome:</label>
            <input
              className="input-add-ingredientes"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}

              maxLength={50} // Limita o nome a 50 caracteres
            />
            <label className="label-quantidade">Quantidade:</label>
            <input
              className="input-add-ingredientes"
              type="number"
              step={1}
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value === "" ? "" : e.target.valueAsNumber)}
              min={0} // Garante que o valor mínimo seja 0
            />
            <label className="label-validade">Validade:</label>
            <input
              className="input-add-ingredientes"
              type="date"
              value={validade}
              onChange={(e) => setValidade(e.target.value)}
            />
            <div className="modal-buttons">
              <button className="button-salvar" onClick={handleSave}>
                Salvar
              </button>
              <button className="button-cancelar" onClick={closeModal}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Estoque;
