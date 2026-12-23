import { useState } from "react";
import "../TelasColaboradoresCss/Login.css";
import { postLogin } from "../../Services/api.js";
import Navbar from "../../components/NavBar/navbar.jsx";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      const response = await postLogin({ email, senha });

      localStorage.setItem("token", response.token);
      localStorage.setItem("tipo_funcionario", response.tipo_funcionario);
      localStorage.setItem("nome", response.nome);

      if (response.token) {
        if (response.tipo_funcionario === "Administrador") {
          window.location.href = "/addlanche";
        } else if (response.tipo_funcionario === "Funcionario") {
          window.location.href = "/colaboradoresinicial";
        } else {
          setError("Tipo de usuário inválido");
        }
      }
    } catch (error) {
      setError(error.response?.data?.error || "Não foi possível acessar a API.");
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <>
      <Navbar />
      <div className="loginPage">
        <div className="forms-container">
          <div className="forms-conteudo">
            <h1 className="titulo-login">ACESSO DA EQUIPE</h1>
            <form onSubmit={handleLogin} className="preencher-forms">
              <input
                type="text"
                placeholder="Email"
                autoComplete="username"
                required
                className="input-login"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <div className="senha-container">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Senha"
                  autoComplete="current-password"
                  required
                  className="input-senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                <button
                  type="button"
                  className="botao-visualizar-senha"
                  onClick={togglePasswordVisibility}
                  aria-label="Mostrar ou ocultar senha"
                >
                  {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </button>
              </div>
              <button className="botao-login" type="submit">
                Entrar
              </button>
              {error && <p className="error-message">{error}</p>}
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

export default Login;
