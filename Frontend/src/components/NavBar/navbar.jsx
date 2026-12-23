import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './navbar.css';
import imglogo from '../../assets/logo/logo.png';
import imgPerfil from '../../assets/icons/iconperfil.png';
import { contarCarrinho } from '../../Services/carrinho';

function Navbar() {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false); // Estado para verificar se o usuário está logado
  const [showDropdown, setShowDropdown] = useState(false); // Estado para controlar o dropdown
  const tipoFuncionario = localStorage.getItem('tipo_funcionario'); // Obtém o tipo de funcionário
  const navigate = useNavigate();
  const [qtdCarrinho, setQtdCarrinho] = useState(contarCarrinho);

  useEffect(() => {
    const atualizar = () => setQtdCarrinho(contarCarrinho());
    window.addEventListener('carrinho:atualizado', atualizar);
    window.addEventListener('storage', atualizar);
    return () => {
      window.removeEventListener('carrinho:atualizado', atualizar);
      window.removeEventListener('storage', atualizar);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token); // Define isLoggedIn como true se o token existir
  }, []); // Executa apenas uma vez ao carregar o componente

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('tipo_funcionario');
    localStorage.removeItem('nome');
    setShowLogoutModal(false);
    setIsLoggedIn(false); // Atualiza o estado para refletir o logout
    navigate('/login'); // Redireciona para a página de login
  };

  const handleProfileClick = () => {
    if (isLoggedIn) {
      setShowLogoutModal(true); // Exibe o modal se o usuário estiver logado
    } else {
      navigate('/login'); // Redireciona para a página de login se não estiver logado
    }
  };

  const toggleDropdown = () => {
    if (!isLoggedIn) return navigate("/");
    if (tipoFuncionario === 'Administrador' || tipoFuncionario === 'Funcionario') {
      setShowDropdown((prev) => !prev); // Alterna o estado do dropdown
    }
  };

  return (
    <header className="header">
      <button className="logo-button" aria-label={isLoggedIn ? "Menu da equipe" : "Início"} title={isLoggedIn ? "Menu da equipe" : "Início"} onClick={toggleDropdown}>
        <img className="logo" src={imglogo} alt="logo" />
      </button>
      {showDropdown && (
        <div className="dropdown-menu dropdown-below">
          {tipoFuncionario === 'Administrador' && (
            <>
              <Link to="/colaboradoresInicial" className="dropdown-link">TELA INICIAL</Link>
              <Link to="/" className="dropdown-link">CARDÁPIO</Link>
              <Link to="/carrinho" className="dropdown-link">CARRINHO</Link>
              <Link to="/comandas" className="dropdown-link">COMANDAS</Link>
              <Link to="/historicopedidos" className="dropdown-link">HISTÓRICO</Link>
              <Link to="/estoque" className="dropdown-link">ESTOQUE</Link>
            </>
          )}
          {tipoFuncionario === 'Funcionario' && (
            <>
              <Link to="/colaboradoresInicial" className="dropdown-link">TELA INICIAL</Link>
              <Link to="/" className="dropdown-link">CARDÁPIO</Link>
              <Link to="/carrinho" className="dropdown-link">CARRINHO</Link>
            </>
          )}
        </div>
      )}

      <div className={isLoggedIn ? "nav-links equipe" : "nav-links"}>
        {tipoFuncionario === 'Administrador' && (
          <>
            <Link to="/comandas" className="nav-link-header">COMANDAS</Link>
            <Link to="/historicopedidos" className="nav-link-header">HISTÓRICO</Link>
            <Link to="/estoque" className="nav-link-header">ESTOQUE</Link>
            <Link to="/addlanche" className="nav-link-header">PRODUTOS</Link>
            <Link to="/addfuncionario" className="nav-link-header">EQUIPE</Link>
          </>
        )}
        {tipoFuncionario === 'Funcionario' && (
          <>
            <Link to="/colaboradoresInicial" className="nav-link-header">TELA INICIAL</Link>
            <Link to="/comandas" className="nav-link-header">COMANDAS</Link>
            <Link to="/historicopedidos" className="nav-link-header">HISTÓRICO</Link>
            <Link to="/estoque" className="nav-link-header">ESTOQUE</Link>
          </>
        )}
        {!tipoFuncionario && (
          <>
            <Link to="/" className="nav-link-header">CARDÁPIO</Link>
            <Link to="/quemsomos" className="nav-link-header">QUEM SOMOS</Link>
            <Link to="/carrinho" className="nav-link-header">
              CARRINHO
              {qtdCarrinho > 0 && (
                <span className="badge-carrinho" aria-label={`${qtdCarrinho} itens no carrinho`}>
                  {qtdCarrinho}
                </span>
              )}
            </Link>
          </>
        )}
      </div>
      <img
        src={imgPerfil}
        alt="Perfil"
        className="perfil"
        onClick={handleProfileClick} // Verifica se exibe o modal ou redireciona
      />
      {showLogoutModal && (
        <div className="logout-modal">
          <div className="logout-modal-content">
            <h2>Deseja sair?</h2>
            <button className="btn-confirm-logout" onClick={handleLogout}>
              Sim
            </button>
            <button
              className="btn-cancel-logout"
              onClick={() => setShowLogoutModal(false)}
            >
              Não
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;