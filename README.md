# Sanctus Panis - Sistema de Gestão para Food Truck

Este projeto é um sistema completo para a gestão de um food truck, desenvolvido com uma arquitetura de frontend e backend. Ele permite gerenciar cardápio, pedidos, funcionários e estoque, além de oferecer uma interface para clientes visualizarem o cardápio e realizarem pedidos.

## Estrutura do Projeto

O projeto está dividido em duas partes principais:

### Backend
- **Tecnologias**: Node.js, Express, Sequelize, MySQL.
- **Funcionalidades**:
  - Gerenciamento de cardápio (CRUD de itens).
  - Gerenciamento de pedidos e itens do pedido.
  - Autenticação e cadastro de funcionários com JWT.
  - Integração com banco de dados MySQL.
- **Localização**: Diretório `Backend/`.

### Frontend
- **Tecnologias**: React, Vite.
- **Funcionalidades**:
  - Exibição do cardápio para clientes.
  - Modal para adicionar itens ao carrinho.
  - Navegação entre páginas.
- **Localização**: Diretório `Frontend/`.

## Instalação local

Use Node.js 22 com npm e Docker com o plugin Docker Compose.

Na raiz do repositório, instale as dependências e crie o arquivo de configuração se ele ainda não existir.

```bash
npm --prefix Backend ci
npm --prefix Frontend ci
test -f Backend/.env || cp Backend/.env.example Backend/.env
```

Preencha `MYSQL_PASSWORD`, `MARIADB_ROOT_PASSWORD` e `JWT_SECRET` em `Backend/.env` com valores distintos. Gere cada valor, por exemplo, com `node -p "require('node:crypto').randomBytes(32).toString('hex')"`.

## Como rodar

Inicie o MariaDB 11.4 e aguarde a verificação de saúde.

```bash
docker compose --env-file Backend/.env up -d --wait db
```

O banco fica disponível em `127.0.0.1:33306` por padrão. O volume `db_data` preserva os dados entre reinicializações. Para parar o banco mantendo o volume, execute `docker compose --env-file Backend/.env stop db`.

Em um terminal aberto na raiz do projeto, inicie o backend. Ele cria as tabelas na ordem das dependências antes de liberar a API em [localhost:3001](http://localhost:3001).

```bash
cd Backend
node server.js
```

Em outro terminal aberto na raiz, inicie o frontend e abra [localhost:5173](http://localhost:5173).

```bash
npm --prefix Frontend run dev
```
