import { preco, categorias } from "../../Services/formatacao";
import { useState, useEffect } from "react";
import { postLanches, getLanches, updateLanches, deleteLanches } from "../../Services/api.js";
import "../TelasSuperAdmCss/AddLanche.css";
import Navbar from "../../components/NavBar/navbar.jsx";

const inicial = {
  nome: "",
  descricao: "",
  preco: "",
  disponibilidade: "disponível",
  imagem: "",
  tipo: "hamburguer",
};

function AddLanche() {
  const [formData, setFormData] = useState(inicial);

  const [mensagem, setMensagem] = useState("");
  const [lanches, setLanches] = useState([]);
  const [editando, setEditando] = useState(null);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(null);

  useEffect(() => {
    const fetchLanches = async () => {
      try {
        const response = await getLanches();
        setLanches(response);
      } catch (error) {
        setMensagem(error.response?.data?.error || "Erro ao carregar a lista.");
      }
    };

    fetchLanches();
  }, []);

  const handleChange = ({ target: { id, value } }) => {
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const dados = { ...formData, preco: formData.preco.trim().replace(",", ".") };
      if (editando) await updateLanches({ ...dados, id: editando.id });
      else await postLanches(dados);
      setMensagem("Cadastro salvo com sucesso!");
      setEditando(null);
      setFormData(inicial);
      setLanches(await getLanches());
    } catch (error) {
      setMensagem(error.response?.data?.error || "Erro ao salvar o cadastro.");
    }
  };

  const handleEdit = (lanche) => {
    if (editando && editando.id === lanche.id) {
      // Se o mesmo lanche for clicado novamente, cancelar a edição
      setEditando(null);
      setFormData({
        nome: "",
        descricao: "",
        preco: "",
        disponibilidade: "disponível",
        imagem: "",
        tipo: "hamburguer",
      });
    } else {
      setEditando(lanche);
      setFormData({
        nome: lanche.nome,
        descricao: lanche.descricao,
        preco: lanche.preco.replace(".", ","),
        disponibilidade: lanche.disponibilidade,
        imagem: lanche.imagem,
        tipo: lanche.tipo,
      });
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteLanches(id);
      setMensagem("Lanche deletado com sucesso!");
      const updatedLanches = await getLanches();
      setLanches(updatedLanches);
      if (editando?.id === id) {
        setEditando(null);
        setFormData(inicial);
      }
    } catch (error) {
      console.error("Erro ao deletar lanche:", error);
      setMensagem(error.response?.data?.error || "Erro ao deletar lanche. Tente novamente.");
    } finally {
      setConfirmandoExclusao(null);
    }
  };

  return (
    <div className="add-lanche-container">
      <Navbar />
      <h1 className="add-lanche-titulo">
        GERENCIAMENTO DE <span>LANCHES</span>
      </h1>
      {mensagem && <p className="mensagem">{mensagem}</p>}
      <div className="grid-container">
        <div className="lanches-list">
          <h2 className="lanches-titulo">Lanches Cadastrados</h2>
          <table className="lanches-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Descrição</th>
                <th>Preço</th>
                <th>Disponibilidade</th>
                <th>Tipo</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lanches.map((lanche) => (
                <tr key={lanche.id}>
                  <td>{lanche.nome}</td>
                  <td>{lanche.descricao}</td>
                  <td>{preco(lanche.preco)}</td>
                  <td>{lanche.disponibilidade}</td>
                  <td>{categorias[lanche.tipo]}</td>
                  <td>
                    <button className="btn-edit-lanche" onClick={() => handleEdit(lanche)}>
                      {editando && editando.id === lanche.id ? "Cancelar" : "Editar"}
                    </button>
                    <button
                      className="btn-delete-lanche"
                      onClick={() => setConfirmandoExclusao(lanche.id)}
                    >
                      Deletar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={handleSubmit} className="add-lanche-form">
          {editando && (
            <div className="form-group">
              <label htmlFor="nomeOriginal" className="form-label">
                Nome Original do Lanche
              </label>
              <input
                type="text"
                className="form-input"
                id="nomeOriginal"
                value={editando.nome}
                disabled
              />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="nome" className="form-label">
              Nome do Lanche
            </label>
            <input
              type="text"
              className="form-input"
              id="nome"
              value={formData.nome}
              onChange={handleChange}
              required
              maxLength={50}
            />
          </div>
          <div className="form-group">
            <label htmlFor="descricao" className="form-label">
              Descrição
            </label>
            <input
              type="text"
              className="form-input"
              id="descricao"
              value={formData.descricao}
              onChange={handleChange}
              required
              maxLength={100}
            />
          </div>
          <div className="form-group">
            <label htmlFor="preco" className="form-label">
              Preço
            </label>
            <input
              type="text"
              className="form-input"
              id="preco"
              value={formData.preco}
              onChange={handleChange}
              inputMode="decimal"
              pattern="[0-9]{1,8}([,.][0-9]{1,2})?"
              required
              maxLength={11}
            />
          </div>
          <div className="form-group">
            <label htmlFor="disponibilidade" className="form-label">
              Disponibilidade
            </label>
            <select
              className="form-input"
              id="disponibilidade"
              value={formData.disponibilidade}
              onChange={handleChange}
              required
            >
              <option value="disponível">Disponível</option>
              <option value="indisponível">Indisponível</option>
              <option value="temporariamente fora de estoque">Temporariamente Fora de Estoque</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="imagem" className="form-label">
              URL da Imagem
            </label>
            <input
              type="text"
              className="form-input"
              id="imagem"
              value={formData.imagem}
              onChange={handleChange}
              required
              maxLength={255}
            />
          </div>
          <div className="form-group">
            <label htmlFor="tipo" className="form-label">
              Tipo
            </label>
            <select
              className="form-input"
              id="tipo"
              value={formData.tipo}
              onChange={handleChange}
              required
            >
              <option value="hamburguer">Hambúrguer</option>
              <option value="pastel">Pastel</option>
              <option value="hotdog">Hot Dog</option>
              <option value="porcao">Porção</option>
              <option value="bebida">Bebida</option>
              <option value="outros">Outros</option>
            </select>
          </div>
          <button type="submit" className="btn-add-lanche">
            {editando ? "Salvar Alterações" : "Adicionar"}
          </button>
        </form>
      </div>
      {confirmandoExclusao && (
        <div className="popup-modal">
          <div className="popup-content">
            <h2>Tem certeza que deseja excluir este lanche?</h2>
            <button onClick={() => handleDelete(confirmandoExclusao)} className="btn-confirm-delete">
              Sim
            </button>
            <button onClick={() => setConfirmandoExclusao(null)} className="btn-cancel-delete">
              Não
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddLanche;
