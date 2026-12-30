# 🏨 AuroraBay-Cypress

![Cypress](https://img.shields.io/badge/Cypress-14.x-17202C?logo=cypress&logoColor=00BF88)
![JavaScript](https://img.shields.io/badge/JavaScript-Node.js%2024-F7DF1E?logo=javascript&logoColor=000000)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Kysely%20%2B%20Supabase-336791?logo=postgresql&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/CI%2FCT-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

Suíte completa de automação de testes **End-to-End (E2E)** e **API** com **Cypress** e **JavaScript** para o sistema **Aurora Bay Hotel & Spa**, estruturada com foco em rastreabilidade de requisitos, isolamento de massa de dados, segurança de credenciais e visibilidade executiva no CI.

---

## 🎯 Sobre o Objeto de Teste

O **Aurora Bay Hotel & Spa** é uma aplicação web de gestão e reservas hoteleiras composta por dois grandes domínios integrados a uma API REST e banco de dados PostgreSQL (Supabase):

- **🌐 Área Pública (Clientes):** busca rápida na página inicial, exploração e filtragem do catálogo de quartos (texto sem acento, comodidades, faixa de preço, capacidade e disponibilidade por período), consulta de detalhes e cálculo de diárias, criação de reserva com validação de CPF e regras de estadia, pagamento simulado (cartão de crédito com parcelamento e PIX), exibição de comprovante/recibo e consulta pública por código (`AUR-XXXXXX`).
- **🔐 Área Administrativa (Equipe do Hotel):** autenticação por perfis (`Administrador` e `Recepcionista`), dashboard operacional com KPIs de reservas/receita, CRUD de quartos com reflexo imediato no catálogo público, gerenciamento de comodidades e gestão completa do ciclo de vida das reservas (filtros, transições de status, histórico auditável e permissões por perfil).
- **🔌 API REST:** cobertura direta de contratos HTTP, autenticação via `Authorization: Bearer <token>`, paginação (`meta`), códigos de erro padronizados, regras de negócio sem passar pela UI (bypass de front-end), RBAC e endpoints sem tela na aplicação (`/api/health`, `/api/customers`, `/api/payments`, `/api/payments/test-cards`, `PUT /api/reservations/:id` e `/api/reservations/:id/history`).

---

## 📚 Documentação de QA (Independente de Ferramenta)

A documentação funcional foi mantida desacoplada da tecnologia de automação, servindo como fonte única de verdade para regras de negócio, critérios de aceitação, matriz de rastreabilidade e dúvidas levantadas para alinhamento dos **Três Amigos**:

- 📘 **[Índice Geral de QA](docs/README.md)** — visão consolidada da documentação e defeitos monitorados.
- 🏗️ **[Arquitetura da Suíte](docs/arquitetura.md)** — decisões técnicas, convenções, estratégia de banco via `cy.task()` e padrões do projeto.
- 🌐 **[Especificações da Área Pública](docs/public/README.md)** (7 funcionalidades em Gherkin declarativo):
  - [Página Inicial e Busca Rápida](docs/public/pagina-inicial.md)
  - [Catálogo de Quartos](docs/public/catalogo-de-quartos.md)
  - [Detalhes do Quarto e Disponibilidade](docs/public/detalhes-do-quarto.md)
  - [Criação de Reserva](docs/public/criacao-de-reserva.md)
  - [Pagamento Simulado](docs/public/pagamento-simulado.md)
  - [Confirmação e Recibo](docs/public/confirmacao-e-recibo.md)
  - [Consulta Pública de Reserva](docs/public/consulta-de-reserva.md)
- 🔐 **[Especificações da Área Administrativa](docs/admin/README.md)** (5 funcionalidades em Gherkin declarativo):
  - [Autenticação Administrativa](docs/admin/autenticacao-administrativa.md)
  - [Dashboard Administrativo](docs/admin/dashboard-administrativo.md)
  - [Gerenciamento de Quartos](docs/admin/gerenciamento-de-quartos.md)
  - [Gerenciamento de Comodidades](docs/admin/gerenciamento-de-comodidades.md)
  - [Gerenciamento de Reservas](docs/admin/gerenciamento-de-reservas.md)
- 🔌 **[Especificações Exclusivas de API REST](docs/cenarios-api.md)** (8 módulos em Gherkin declarativo): utilitários (`/api/health`, `/api/test/reset`), autenticação JWT/RBAC, gestão de clientes (`/api/customers`), quartos e disponibilidade, comodidades, reservas (`PUT`/`PATCH`/`DELETE`/histórico), pagamentos simulados e dashboard administrativo.

---

## 🧠 Técnicas e Estratégias de Teste Aplicadas

| Técnica / Prática | Como é aplicada neste repositório |
|---|---|
| **Especificação por Exemplos (BDD)** | Todos os cenários partem de especificações declarativas em Gherkin (`docs/`), com rastreabilidade direta entre regra de negócio (`RN-*`) e teste automatizado. |
| **Análise de Valor-Limite** | Testes explícitos de fronteiras de estadia (`1`, `30` e `31` noites), antecedência (`365` e `366` dias), capacidade máxima do quarto (`2` vs. `3` hóspedes) e sobreposição exata de check-out/check-in no mesmo dia. |
| **Particionamento por Equivalência** | Classes válidas e inválidas para CPF (ausente, dígitos verificadores inválidos, válido), cartão de crédito (aprovado, recusado, expirado, à vista e parcelado), PIX (`approved`, `pending`) e faixa de preço inconsistente. |
| **Transição de Estados** | Validação da máquina de estados das reservas (`pending` → `confirmed` → `completed`/`cancelled`), garantindo bloqueio de transições proibidas (`422`), histórico auditável e liberação de disponibilidade após cancelamento. |
| **Tabela de Decisão e RBAC** | Verificação de permissões combinando perfil (`Administrador`, `Recepcionista`, usuário inativo) e status da reserva em operações sensíveis de UI e API (`403`, `409`, `422`, `204`). |
| **Isolamento e Teardown Garantido** | Cada cenário cria sua própria massa no PostgreSQL via `cy.task()` e registra limpeza automática em pilha **LIFO** executada no `afterEach`, evitando poluição de dados mesmo quando um teste falha. |
| **Testes Híbridos (UI + API + Banco)** | Fluxos ponta a ponta na interface combinados com chamadas HTTP autenticadas (`cy.apiRequest`) para regras de contrato/RBAC e asserções diretas no banco para confirmar persistência real. |

---

## 🛠️ Ferramenta, Stack e Arquitetura

A automação foi construída em **Cypress + JavaScript (Node.js)** utilizando recursos idiomáticos do ecossistema:

- **Core:** [Cypress 14](https://www.cypress.io/) com JavaScript (CommonJS) e Node.js 24 LTS.
- **Seletores resilientes:** atributos dedicados (`data-qa-id` via `cy.getByQaId`) e consultas semânticas/acessíveis (`findByRole`, `findByLabelText`) com `@testing-library/cypress`.
- **Abstração de telas:** **Page Object Model** com 12 Page Objects em `cypress/support/pages/` centralizados pelo agregador `app` (`cypress/support/app.js`).
- **Comandos customizados (`cypress/support/commands.js`):**
  - `cy.getByQaId()` — consulta padronizada por `data-qa-id`;
  - `cy.fillField()` — preenchimento seguro de campos (incluindo limpeza de strings vazias);
  - `cy.apiRequest()` — requisições HTTP integradas à variável `API_BASE_URL` (suportando tanto cookies de sessão quanto headers `Authorization: Bearer <token>`);
  - `cy.apiLogin()` — autenticação direta via `POST /api/auth/login` por perfil (`'admin'` ou `'receptionist'`), retornando o token JWT para os testes de API.
- **Gestão de massa via `cy.task()`:** conexão PostgreSQL com **Kysely** + **pg** isolada no processo Node.js (`cypress/support/tasks/db.js`), respeitando o modelo de execução do Cypress.
- **Relatórios múltiplos:**
  - Resumo executivo completo em Markdown (`scripts/ci-summary.js` → `reports/summary.md` e `$GITHUB_STEP_SUMMARY`);
  - Relatório HTML interativo com screenshots embutidos (`cypress-mochawesome-reporter` → `reports/html/index.html`);
  - Relatório JUnit XML (`mocha-junit-reporter` → `reports/junit/*.xml`).

```text
├── .github/workflows/tests.yml   # Pipeline de Testes Contínuos (CI/CT)
├── cypress/
│   ├── e2e/
│   │   ├── public/               # 7 specs (41 cenários) — Área Pública (UI)
│   │   ├── admin/                # 5 specs (24 cenários) — Área Administrativa (UI)
│   │   └── api/                  # 8 specs (41 cenários) — Testes Exclusivos de API REST
│   └── support/
│       ├── pages/                # 12 Page Objects (*.page.js)
│       ├── tasks/db.js           # Tarefas Node.js (Kysely + PostgreSQL)
│       ├── db.js                 # Wrapper cy.task() com teardown LIFO
│       ├── commands.js           # Comandos customizados do Cypress
│       ├── helpers.js            # Datas (fuso do hotel), IDs únicos e apiUrl
│       ├── app.js                # Agregador unificado (db + Page Objects)
│       └── e2e.js                # Setup global e hook afterEach de limpeza
├── docs/                         # Documentação funcional (Gherkin) e arquitetura
├── scripts/
│   ├── list-tests.js             # Listagem rápida dos cenários sem abrir browser
│   └── ci-summary.js             # Gerador de relatório completo para o GitHub Actions
├── cypress.config.js             # Configuração Cypress, dotenv e hooks before/after:run
├── reporter-config.json          # Configuração de múltiplos reporters
└── .env.example                  # Modelo de variáveis de ambiente (sem segredos)
```

---

## 🔒 Tratamento de Credenciais e Dados Sensíveis

A segurança de credenciais e chaves de acesso é tratada desde o desenvolvimento local até a execução no CI:

1. **Zero segredos versionados:** o arquivo `.env` (além de `.env.local` e `.env.*.local`) está bloqueado no [`.gitignore`](.gitignore). Apenas o modelo sanitizado [`.env.example`](.env.example) é versionado para documentar as variáveis necessárias.
2. **Nenhuma credencial no código-fonte:** URLs, string de conexão do banco e senhas dos perfis (`ADMIN_*`, `RECEPTIONIST_*`, `INACTIVE_USER_*`) são carregadas exclusivamente em tempo de execução via `dotenv` no [`cypress.config.js`](cypress.config.js) e validadas com falha imediata (`requireEnv`) caso alguma variável obrigatória não esteja definida.
3. **Segregação no GitHub Actions (`vars` vs. `secrets`):** no pipeline [`.github/workflows/tests.yml`](.github/workflows/tests.yml), parâmetros não sensíveis (`BASE_URL`, `API_BASE_URL`, `DATABASE_SSL`, `HOTEL_TIMEZONE`) ficam em **Repository Variables**, enquanto `DATABASE_URL` e as credenciais administrativas ficam protegidas em **Repository Secrets** (mascaradas automaticamente nos logs).
4. **Validação *fail-fast* sem exposição:** o job `check-env` verifica a presença de todas as variáveis obrigatórias antes de iniciar a suíte usando `test -n` — **nunca imprimindo valores** — e bloqueia conexões diretas ao Supabase (`@db.*.supabase.co`), exigindo o **Session Pooler** compatível com IPv4.
5. **Validação de PRs sem acesso a segredos:** em eventos de `push` e `pull_request`, o job `validate` confere sintaxe e listagem dos testes com `CYPRESS_INSTALL_BINARY=0` e uma URL fictícia de banco, sem expor nem depender de nenhum segredo do repositório.

---

## 📊 Cobertura e Defeitos Conhecidos Monitorados

A suíte cobre **106 cenários automatizados** distribuídos em **20 arquivos de teste**:

- **🌐 Área Pública (`cypress/e2e/public/`):** 7 arquivos · 41 cenários.
- **🔐 Área Administrativa (`cypress/e2e/admin/`):** 5 arquivos · 24 cenários.
- **🔌 API REST (`cypress/e2e/api/`):** 8 arquivos · 41 cenários (39 ativos + 2 pendentes com `it.skip` para `POST /api/test/reset`, evitando reset destrutivo em banco compartilhado).

Os **2 defeitos conhecidos** da aplicação são monitorados tanto na camada de interface quanto diretamente nos contratos da API REST:

| Bug | Regra | Cobertura (UI + API) | Comportamento esperado vs. atual |
|---|---|---|---|
| **BUG-01** | `RN-PAY-08` | `public/pagamento-simulado.cy.js` e `api/pagamentos.cy.js` (11x no cartão) | Deveria registrar R$ 1.100,00 (+10%), mas o backend subtrai R$ 100,00 e persiste R$ 1.000,00. |
| **BUG-02** | `RN-DISP-04` | `public/detalhes-do-quarto.cy.js`, `api/quartos.cy.js` (`/availability`) e `api/reservas.cy.js` (`POST /api/reservations`) | Suíte Romântica com Hidromassagem anunciada para 2 hóspedes, mas a validação rejeita 2 ou mais hóspedes (`422 CAPACITY_EXCEEDED`). |

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- **Node.js 18+** (recomendado Node.js 24 LTS)
- **Yarn 1.x** (`yarn --version`) ou npm

### 1. Instalar dependências

```bash
yarn install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo e preencha com os dados do seu ambiente alvo:

```bash
cp .env.example .env
```

Consulte [`.env.example`](.env.example) para a lista completa de variáveis (`BASE_URL`, `API_BASE_URL`, `DATABASE_URL`, `DATABASE_SSL`, `HOTEL_TIMEZONE` e credenciais administrativas).

### 3. Comandos disponíveis

```bash
# Listar todos os cenários descobertos sem abrir o navegador
yarn test:list

# Executar toda a suíte em modo headless (gera HTML, JUnit e resumo Markdown)
yarn test

# Executar toda a suíte com navegador visível
yarn test:headed

# Abrir o Cypress Test Runner em modo interativo
yarn test:open

# Executar apenas a Área Pública (41 cenários)
yarn test:public

# Executar apenas a Área Administrativa (24 cenários)
yarn test:admin

# Executar apenas os testes exclusivos de API REST (41 cenários)
yarn test:api

# Exibir no terminal o resumo detalhado em Markdown da última execução
yarn report:summary
```

---

## 🔄 Integração Contínua (CI/CT) e Relatórios

O pipeline em [`.github/workflows/tests.yml`](.github/workflows/tests.yml) opera em dois fluxos:

- **Validação rápida (`push` na `main` e `pull_request`):** valida a sintaxe dos scripts e lista os 106 cenários descobertos sem instalar navegador ou acessar segredos.
- **Regressão completa (`workflow_dispatch` sob demanda):** valida variáveis e disponibilidade do ambiente alvo (`check-env`), executa toda a suíte Cypress com cache do binário, publica o **resumo completo de todos os 106 cenários diretamente no GitHub Actions Job Summary** (com status por cenário, duração, tentativas, erros detalhados e classificação automática entre bugs conhecidos e regressões inesperadas) e faz upload dos artefatos (`reports/html`, `reports/junit`, `reports/summary.md`, `reports/results.json` e `cypress/screenshots`) com retenção de 30 dias.
