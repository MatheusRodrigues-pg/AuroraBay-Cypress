# Arquitetura da Suíte de Automação — Aurora Bay Hotel & Spa

Este documento registra as decisões e padrões da suíte E2E e API com **Cypress** e **JavaScript**.

## Estrutura de pastas

- `docs/public/` e `docs/admin/`: especificações funcionais em Gherkin declarativo por funcionalidade, independentes da ferramenta de automação.
- `output/`: relatórios e evidências de execuções exploratórias/funcionais (ignorado pelo Git, exceto `.gitkeep`).
- `cypress/e2e/`: arquivos de teste (`*.cy.js`), agrupados por módulo:
  - `public/`: 7 módulos (41 cenários) cobrindo a jornada pública de clientes.
  - `admin/`: 5 módulos (24 cenários) cobrindo a área administrativa (UI e validações de API/RBAC).
- `cypress/support/`:
  - `pages/`: 12 Page Objects (`*.page.js`) encapsulando seletores e ações de tela.
  - `tasks/db.js`: utilitários Node.js de conexão e manipulação no PostgreSQL (Supabase) via Kysely e `pg`, registrados como `cy.task()` no `cypress.config.js`.
  - `db.js`: camada de acesso ao banco no lado do teste que encapsula `cy.task()` com rastreamento automático de recursos criados e limpeza garantida em ordem LIFO (`afterEach`).
  - `helpers.js`: funções auxiliares de datas (`daysFromToday` respeitando `HOTEL_TIMEZONE`), geração de identificadores únicos (`uniqueId`) e resolução de endpoints da API (`apiUrl`).
  - `commands.js`: comandos customizados do Cypress (`cy.getByQaId`, `cy.fillField`, `cy.apiRequest`).
  - `app.js`: agregador unificado `app` expondo `app.db` e todos os Page Objects para os arquivos de teste.
  - `e2e.js`: ponto de entrada de suporte do Cypress (carrega `@testing-library/cypress`, `cypress-mochawesome-reporter`, comandos customizados e hook global `afterEach` de teardown de massa).
- `scripts/list-tests.js`: utilitário para listar rapidamente todos os cenários descobertos sem abrir o navegador.
- `scripts/ci-summary.js`: gerador de resumo detalhado em Markdown (`reports/summary.md` e `$GITHUB_STEP_SUMMARY` no CI) a partir de `reports/results.json`, exibindo todos os cenários, status, durações, tentativas, falhas detalhadas e status dos defeitos conhecidos (`BUG-01` e `BUG-02`).
- `.github/workflows/tests.yml`: pipeline de Testes Contínuos (CI/CT) no GitHub Actions.

## Convenções e boas práticas Cypress

1. **Seletores resilientes:** priorizar atributos de teste (`data-qa-id` via `cy.getByQaId`) e consultas acessíveis/semânticas (`findByRole`, `findByLabelText` via `@testing-library/cypress`), evitando seletores frágeis de CSS/XPath.
2. **Isolamento e teardown garantido:** cada teste prepara sua própria massa diretamente via `cy.task()` (PostgreSQL/Kysely). Todos os registros criados são registrados automaticamente em uma pilha LIFO e removidos no hook global `afterEach`, garantindo limpeza mesmo quando um teste falha.
3. **Execução de banco via `cy.task()`:** como os testes do Cypress executam no contexto do navegador, toda comunicação com o PostgreSQL ocorre no processo Node.js através das tarefas registradas em `setupNodeEvents` (`cypress.config.js`).
4. **Testes de API autenticados:** validações de permissões (RBAC) e regras da máquina de estados usam `cy.apiRequest()` (baseado em `cy.request()`), aproveitando automaticamente os cookies de sessão da autenticação realizada na interface e a variável `API_BASE_URL`.
5. **Configuração por ambiente:** URLs (`BASE_URL`, `API_BASE_URL`), fuso horário (`HOTEL_TIMEZONE`), conexão de banco (`DATABASE_URL`, `DATABASE_SSL`) e credenciais administrativas são carregados do `.env` via `dotenv` no `cypress.config.js`. Nunca versionar segredos.
6. **Relatórios múltiplos:** configurado via `cypress-multi-reporters` (`reporter-config.json`) gerando saída no terminal (`spec`), relatório JUnit XML (`reports/junit/`) e relatório HTML interativo com screenshots de falhas (`reports/html/`).

## Comandos principais

- Listar testes descobertos: `yarn test:list`
- Executar toda a suíte (headless): `yarn test`
- Executar com navegador visível: `yarn test:headed`
- Abrir modo interativo (Test Runner): `yarn test:open`
- Executar apenas Área Pública: `yarn test:public`
- Executar apenas Área Administrativa: `yarn test:admin`
