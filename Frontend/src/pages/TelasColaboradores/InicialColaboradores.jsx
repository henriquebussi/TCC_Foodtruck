import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../TelasColaboradoresCss/InicialColaboradores.css';
import Navbar from '../../components/NavBar/navbar.jsx';
import { getPedidosAtivos, getPedidosByDate, getEstoque } from '../../Services/api';
import { preco } from '../../Services/formatacao';
import { alertasEstoque } from '../../Services/estoque';

const centavos = (pedido) => Math.round(Number(pedido.Total) * 100);

function BoasVindasColaborador() {
  const [nome, setNome] = useState('Colaborador');
  const [resumo, setResumo] = useState(null);
  const [erro, setErro] = useState('');
  const tipo = localStorage.getItem('tipo_funcionario');

  useEffect(() => {
    const nomeSalvo = localStorage.getItem('nome');
    if (nomeSalvo) {
      setNome(nomeSalvo);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const [ativos, hoje, estoque] = await Promise.all([
          getPedidosAtivos(),
          getPedidosByDate('hoje'),
          getEstoque(),
        ]);
        if (!ativo) return;
        setResumo({ ativos: ativos.pedidos, hoje: hoje.pedidos, estoque: estoque.itens || [] });
        setErro('');
      } catch {
        if (ativo) setErro('Não foi possível carregar o resumo do dia.');
      }
    }
    carregar();
    const timer = setInterval(carregar, 30000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, []);

  const online = resumo?.ativos.filter((p) => p.tipo_pedido === 'delivery') || [];
  const mesasAbertas =
    resumo?.ativos.filter((p) => p.tipo_pedido === 'comer no local' && p.Status === 'em preparação')
      .length || 0;
  const emPreparo = online.filter((p) => p.Status === 'em preparação').length;
  const prontos = online.filter((p) => p.Status === 'pronto para entrega').length;
  const vendidos = resumo?.hoje.filter((p) => p.Status === 'entregue') || [];
  const faturamento = vendidos.reduce((soma, p) => soma + centavos(p), 0) / 100;
  const problemas = (resumo?.estoque || [])
    .map((item) => ({ item, alertas: alertasEstoque(item) }))
    .filter(({ alertas }) => alertas.length);

  const cartoes = [
    ['/comandas', 'Mesas abertas', mesasAbertas, 'ver comandas'],
    ['/comandas', 'Online em preparo', emPreparo, 'ver pedidos'],
    ['/comandas', 'Prontos p/ entregar ou retirar', prontos, 'ver pedidos'],
    ['/historicopedidos', 'Vendas de hoje', preco(faturamento), `${vendidos.length} pedido(s) entregue(s)`],
    ['/estoque', 'Alertas de estoque', problemas.length, 'ver estoque'],
  ];

  return (
    <main>
      <Navbar />

      <div className="quem_somos banner-colab">
        <div className="boas_vindas_img">
          <div className="img_overlay"></div>
        </div>
        <div className="quem_somos_text">
          <h1>Boas-vindas, {nome}</h1>
          <p>Espero que tenha um ótimo dia de trabalho na <strong>Sanctus Panis</strong></p>
        </div>
      </div>

      <section className="painel-dia" aria-label="Resumo do dia">
        <h2>Resumo do dia</h2>
        {erro && <p role="alert" className="painel-erro">{erro}</p>}
        <div className="cards-resumo">
          {cartoes.map(([destino, titulo, valor, legenda]) => (
            <Link key={titulo} to={destino} className="card-resumo">
              <span className="card-resumo-titulo">{titulo}</span>
              <strong className="card-resumo-valor">{resumo ? valor : '…'}</strong>
              <span className="card-resumo-legenda">{legenda}</span>
            </Link>
          ))}
        </div>

        {problemas.length > 0 && (
          <div className="painel-alertas">
            <h3>Atenção no estoque</h3>
            <ul>
              {problemas.map(({ item, alertas }) => (
                <li key={item.id}>
                  <strong>{item.nome}</strong>
                  {alertas.map((alerta) => (
                    <span key={alerta.tipo} className={`selo-estoque ${alerta.tipo}`}>
                      {alerta.texto}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        )}

        <h3>Atalhos</h3>
        <div className="atalhos">
          <Link to="/comandas">Comandas</Link>
          <Link to="/historicopedidos">Histórico</Link>
          <Link to="/estoque">Estoque</Link>
          {tipo === 'Administrador' && <Link to="/addlanche">Produtos</Link>}
          {tipo === 'Administrador' && <Link to="/addfuncionario">Equipe</Link>}
        </div>
      </section>
    </main>
  );
}

export default BoasVindasColaborador;
