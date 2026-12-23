# Sanctus Panis

Sistema de gestão de food truck com cardápio público, carrinho, delivery, comandas de mesa, histórico, estoque e equipe. O React com Vite fica em `Frontend/`. A API Express usa Sequelize e MySQL ou MariaDB em `Backend/`.

## Preparar a demonstração local

Use Node.js 22, npm e Docker Compose. Execute os comandos na raiz do repositório.

```bash
npm run setup
test -f Backend/.env || cp Backend/.env.example Backend/.env
```

Preencha `MYSQL_PASSWORD`, `MARIADB_ROOT_PASSWORD`, `JWT_SECRET` e `DEMO_PASSWORD` em `Backend/.env`. Gere um valor diferente para cada campo com `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Em uma instalação existente, preserve as senhas do banco.

```bash
docker compose --env-file Backend/.env up -d --wait db
npm run db:seed
npm start
```

Em outro terminal, rode `npm run dev`. Abra [o cardápio](http://localhost:5173/) ou [o login da equipe](http://localhost:5173/login). O Vite encaminha `/api` para a API na porta 3001. O MariaDB local usa a porta 33306. Para parar o banco mantendo os dados, execute `docker compose --env-file Backend/.env stop db`.

| Perfil | E-mail | Recursos |
| --- | --- | --- |
| Administrador | `admin@foodtruck.test` | Produtos, equipe e todas as funções de atendimento |
| Funcionário | `equipe@foodtruck.test` | Comandas, estoque e histórico |

A senha inicial das contas de demonstração é o valor de `DEMO_PASSWORD` usado na primeira carga. Acesse o menu da equipe pelo logotipo. As mesas 2 e 5 começam abertas. Há pedidos de entrega, pedidos concluídos e um cancelamento para testar os filtros.

### Banco de dados

- `npm run db:init` cria as tabelas e adiciona os campos de endereço, referência e status de pagamento em instalações anteriores. Faça backup antes de migrar um banco existente.
- `npm run db:seed` inclui a inicialização. Em um banco novo, cria 2 usuários, 12 produtos, 10 ingredientes, 9 pedidos e 18 linhas de pedido. Reutiliza e-mails e nomes de produtos e ingredientes existentes, preservando as senhas. Só inclui pedidos fictícios se a tabela de pedidos estiver vazia.
- Use a carga fictícia em uma base dedicada a demonstrações. Para operar com dados reais, remova as contas de teste após criar e validar uma conta administrativa própria. O estoque é atualizado manualmente.

## Publicar em um projeto Vercel

1. Crie um banco MySQL ou MariaDB hospedado e acessível pela Vercel. Copie a URL de conexão no formato `mysql://usuario:senha@host:3306/banco` com os caracteres especiais codificados. Também é possível usar os cinco campos de conexão do `Backend/.env.example`.
2. Na sua máquina, prepare esse banco uma vez. O exemplo abaixo usa Bash e lê a URL sem exibir a senha no terminal. `MYSQL_URL` tem precedência sobre os dados de conexão locais. Defina `MYSQL_SSL` conforme o provedor.

   ```bash
   read -rs -p "URL do banco hospedado: " url_banco
   MYSQL_URL="$url_banco" MYSQL_SSL=true npm run db:seed
   unset url_banco
   ```

   Para criar somente a estrutura, substitua `db:seed` por `db:init`. A inicialização requer permissões de criação e alteração de tabelas. O build nunca executa a carga.
3. Importe o repositório na Vercel com o diretório raiz `.` e o preset **Other**. Mantenha os comandos de instalação e build definidos em [vercel.json](vercel.json).
4. Configure `MYSQL_URL`, `MYSQL_SSL` e uma chave aleatória `JWT_SECRET` nas variáveis do projeto. Mantenha `DEMO_PASSWORD` somente na máquina em que rodou a carga. Deixe `VITE_API_URL` sem valor para usar a mesma origem. Nunca use o prefixo `VITE_` para credenciais.
5. Publique e confira `/api/lanches`, `/`, `/login` e `/comandas`. O arquivo [api/index.js](api/index.js) recebe as requisições da API e as demais rotas de navegação abrem a aplicação React.

### Pagamentos

A demonstração aceita dinheiro na entrega sem credenciais externas. O registro de pagamento em mesa é manual. Para o checkout online de delivery, configure `APP_URL` com a origem HTTPS pública, `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET` e `MERCADO_PAGO_SANDBOX=true` para testes. Cadastre o evento de pagamentos em `https://seu-dominio/api/webhook/mercadopago` no Mercado Pago e use a assinatura secreta dessa integração.

O pedido entra em preparação após confirmação assinada e consulta de pagamento aprovado em reais pelo valor do pedido. Pagamentos sem confirmação ficam aguardando e são excluídos das comandas ativas. Estornos e conciliação de pagamentos pendentes são manuais. Valide o fluxo com credenciais de teste antes de ativar cobranças reais.

## Verificação

```bash
npm run lint
npm test
npm run build
```

Os testes de regras e carrinho rodam sem banco. Para incluir a integração HTTP, use um banco descartável cujo nome termine em `_test`. A suíte cria pedidos nesse banco e simula o Mercado Pago. Com a URL em `TEST_MYSQL_URL` exportada no terminal e as chaves locais configuradas, rode os dois comandos abaixo.

```bash
MYSQL_URL="${TEST_MYSQL_URL:?Defina o banco de teste}" npm run db:seed
npm test
```

O arquivo [Backend/test.rest](Backend/test.rest) reúne exemplos de chamadas.

## Tecnologias utilizadas

### Frontend
- **React 18** e **React DOM**
- **Vite 6** (build e servidor de desenvolvimento)
- **React Router DOM 7** (roteamento)
- **Material UI (MUI) 7** com **Emotion** (interface e ícones)
- **Axios** (requisições HTTP)
- **ESLint 9** (linting)

### Backend
- **Node.js 22** (ES Modules)
- **Express 4** (API REST)
- **Sequelize 6** e **mysql2** (ORM e driver)
- **MariaDB 11.4** / **MySQL** (banco de dados)
- **JSON Web Token (JWT)** e **bcryptjs** (autenticação e hash de senhas)
- **CORS** e **dotenv** (configuração e variáveis de ambiente)
- **moment-timezone** (tratamento de datas e fusos horários)
- **Nodemon** (recarregamento em desenvolvimento)

### Infraestrutura e Integrações
- **Docker Compose** (ambiente local do banco de dados)
- **Vercel** (hospedagem do frontend e API serverless via [api/index.js](api/index.js))
- **Mercado Pago** (checkout online e webhook de pagamentos para delivery)
