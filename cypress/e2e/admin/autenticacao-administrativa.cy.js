const { app } = require('../../support/app')

describe('Autenticação na área administrativa', () => {
  it('Autenticar usuário administrativo ativo — Administrador', () => {
    const { email, password } = app.adminLogin.credentials.admin

    app.adminLogin.goto()
    app.adminLogin.login(email, password)

    cy.location('pathname').should('eq', '/admin')
    app.adminDashboard.userRole.should('contain.text', 'Administrador')
  })

  it('Autenticar usuário administrativo ativo — Recepcionista', () => {
    const { email, password } = app.adminLogin.credentials.receptionist

    app.adminLogin.goto()
    app.adminLogin.login(email, password)

    cy.location('pathname').should('eq', '/admin')
    app.adminDashboard.userRole.should('contain.text', 'Recepcionista')
  })

  it('Encerrar sessão administrativa', () => {
    app.adminLogin.loginAsAdmin()

    app.adminDashboard.logout()

    cy.location('pathname').should('match', /\/admin\/login/)

    app.adminDashboard.goto()
    cy.location('pathname').should('match', /\/admin\/login/)
  })

  it('Impedir autenticação com senha incorreta', () => {
    const { email } = app.adminLogin.credentials.admin

    app.adminLogin.goto()
    app.adminLogin.login(email, 'SenhaIncorreta@000')

    app.adminLogin.errorAlert.should('be.visible')
    cy.location('pathname').should('match', /\/admin\/login/)
  })

  it('Impedir autenticação com e-mail não cadastrado', () => {
    app.adminLogin.goto()
    app.adminLogin.login('naoexiste@aurorabay.com', 'Qualquer@123')

    app.adminLogin.errorAlert.should('be.visible')
    cy.location('pathname').should('match', /\/admin\/login/)
  })

  it('Impedir autenticação de usuário administrativo desativado', () => {
    const { email, password } = app.adminLogin.credentials.inactive

    app.adminLogin.goto()
    app.adminLogin.login(email, password)

    app.adminLogin.errorAlert.should('be.visible')
    cy.location('pathname').should('match', /\/admin\/login/)
  })

  it('Bloquear acesso à área administrativa sem autenticação válida', () => {
    app.adminDashboard.goto()

    cy.location('pathname').should('match', /\/admin\/login/)
  })
})
