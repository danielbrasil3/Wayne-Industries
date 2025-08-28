# Wayne Industries - Gotham Security Portal

Sistema completo de monitoramento, controle de acessos e gestão de recursos para ambientes corporativos, inspirado no universo Wayne Enterprises.

## Visão Geral

Este projeto simula um portal de segurança corporativa, permitindo:
- **Gestão de Recursos:** Cadastro, edição e remoção de equipamentos, veículos e dispositivos.
- **Monitoramento de Acessos:** Visualização de logs de acesso, filtros, exportação e estatísticas.
- **Dashboard:** Visão geral com gráficos, indicadores e status dos sistemas.
- **Autenticação:** Controle de acesso por usuário e papel (admin, gerente, funcionário).

## Tecnologias Utilizadas

- **Node.js** + **Express** (backend)
- **HTML/CSS/JS** puro (frontend)
- **Arquivos JSON** como banco de dados simulado
- **JWT** para autenticação
- **Helmet, CORS, Rate Limit** para segurança

## Estrutura do Projeto

```
.
├── public/                # Frontend (HTML, CSS, JS)
│   ├── dashboard/
│   ├── loginPage/
│   ├── logsAcessos/
│   └── recursos/
├── src/
│   ├── data/
│   │   ├── db.json        # Banco de dados simulado
│   │   └── logs.json      # Logs de acesso simulados
│   └── routes/            # Rotas da API (Express)
├── server.js              # Servidor Express principal
├── .env                   # Variáveis de ambiente (veja abaixo)
├── package.json
└── README.md
```

## Como Rodar Localmente

### 1. Pré-requisitos

- [Node.js](https://nodejs.org/) (v16+ recomendado)
- npm (geralmente já incluso com o Node)

### 2. Clone o repositorio

```sh
git clone https://github.com/danielbrasil3/Wayne-Industries.git
```

### 3. Instale as dependências

```sh
npm install
```

### 4. Configure o arquivo `.env`

Crie um arquivo `.env` na raiz do projeto com o seguinte (exemplo):

```
JWT_SECRET=waynebatsecret
JWT_EXPIRES_IN=2h
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

- **JWT_SECRET:** Chave secreta para tokens JWT (altere para produção!)
- **JWT_EXPIRES_IN:** Tempo de expiração do token (ex: 2h)
- **CORS_ORIGIN:** Origem permitida para requisições (ajuste conforme necessário)

### 5. Execute o servidor

```sh
node server.js
```

O servidor estará disponível em [http://localhost:3000](http://localhost:3000).

### 6. Acesse o sistema

Abra no navegador: [http://localhost:3000](http://localhost:3000)

## Usuários e Senhas Padrão

O sistema já vem com usuários cadastrados em `src/data/db.json`:

| Usuário         | Senha | Papel        |
|-----------------|-------|-------------|
| admin           | 123   | admin       |
| gerente         | 123   | gerente     |
| func            | 123   | funcionario |

- **admin:** acesso total
- **gerente:** acesso gerencial (sem exclusão de usuários)
- **funcionario:** acesso somente leitura

## Funcionalidades

### Login

- Autenticação via JWT
- Sessão armazenada no `localStorage` do navegador

### Dashboard

- Indicadores de recursos, acessos, alertas e usuários ativos
- Gráficos de acessos por área e status dos recursos

### Gestão de Recursos

- Listagem, filtro, adição, edição e remoção de recursos
- Modal de confirmação para exclusão
- Controle de permissões por papel

### Logs de Acesso

- Tabela de logs com filtros por usuário, status e local
- Exportação para CSV
- Estatísticas em tempo real
- Modal de detalhes do acesso

## Observações

- **Banco de dados:** O sistema utiliza arquivos JSON (`db.json` e `logs.json`). Eles são sobrescritos ao iniciar o servidor na rota `/` para simulação.
- **Ambiente de produção:** Para uso real, recomenda-se substituir o armazenamento por um banco de dados de verdade e reforçar as validações de segurança.
- **Senhas:** No exemplo, as senhas estão em texto puro para facilitar testes. Em produção, utilize hashes (bcrypt).

## Scripts Úteis

- `npm install` — instala as dependências
- `node server.js` — inicia o servidor

## Licença

Projeto acadêmico/simulador — uso livre para fins educacionais.

---

Wayne Industries © 2025 — Gotham City Security
