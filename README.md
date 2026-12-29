# AuroraBay-Cypress

Suíte de automação de testes E2E e API com **Cypress** e **JavaScript** para o **Aurora Bay Hotel & Spa**.

## Pré-requisitos
- Node.js 18+ (recomendado Node.js 24 LTS)
- Yarn 1.x (`yarn --version`) ou npm

## Instalação

```bash
yarn install
```

O binário do Cypress é baixado automaticamente durante a instalação das dependências.

## Configuração de ambiente

Copie o arquivo de exemplo e preencha as variáveis do ambiente alvo:

```bash
cp .env.example .env
```

Consulte [.env.example](.env.example) para a lista completa de variáveis esperadas:
- **Aplicação e API:** `BASE_URL`, `API_BASE_URL`
- **Banco de Dados PostgreSQL (Supabase):** `DATABASE_URL`, `DATABASE_SSL`
- **Regras da Aplicação:** `HOTEL_TIMEZONE`
- **Credenciais Administrativas (Testes E2E):** `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `RECEPTIONIST_EMAIL`, `RECEPTIONIST_PASSWORD`, `INACTIVE_USER_EMAIL`, `INACTIVE_USER_PASSWORD`

Nunca versionar o arquivo `.env`.

## Comandos

```bash
# Listar todos os cenários descobertos na suíte
yarn test:list

# Executar toda a suíte em modo headless
yarn test

# Executar toda a suíte com navegador visível
yarn test:headed

# Abrir o Cypress Test Runner em modo interativo
yarn test:open

# Executar apenas os cenários da Área Pública
yarn test:public

# Executar apenas os cenários da Área Administrativa
yarn test:admin
```

## Relatórios e Evidências

Após a execução headless (`yarn test`):
- **Terminal:** resumo completo (`spec` reporter)
- **Relatório HTML:** `reports/html/index.html` (`cypress-mochawesome-reporter`, com screenshots embutidos em falhas)
- **Relatório JUnit XML:** `reports/junit/results-*.xml` (`mocha-junit-reporter`)
- **Screenshots de falhas:** `cypress/screenshots/`

## Documentação

- [Arquitetura da suíte](docs/arquitetura.md)
- [Índice geral de QA](docs/README.md)
- [Especificações da Área Pública](docs/public/README.md)
- [Especificações da Área Administrativa](docs/admin/README.md)
