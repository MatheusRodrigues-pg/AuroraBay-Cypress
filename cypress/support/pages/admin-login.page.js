function requireEnv(name) {
  const value = Cypress.env(name)
  if (!value) {
    throw new Error(`Variável de ambiente ${name} não definida no arquivo .env.`)
  }
  return value
}

class AdminLoginPage {
  get emailInput() {
    return cy.findByLabelText('E-mail')
  }

  get passwordInput() {
    return cy.findByLabelText('Senha')
  }

  get submitButton() {
    return cy.findByRole('button', { name: 'Entrar' })
  }

  get errorAlert() {
    return cy.getByQaId('login-error')
  }

  get credentials() {
    return {
      admin: {
        email: requireEnv('ADMIN_EMAIL'),
        password: requireEnv('ADMIN_PASSWORD'),
      },
      receptionist: {
        email: requireEnv('RECEPTIONIST_EMAIL'),
        password: requireEnv('RECEPTIONIST_PASSWORD'),
      },
      inactive: {
        email: requireEnv('INACTIVE_USER_EMAIL'),
        password: requireEnv('INACTIVE_USER_PASSWORD'),
      },
    }
  }

  goto() {
    cy.visit('/admin/login')
  }

  login(email, password) {
    this.emailInput.fillField(email)
    this.passwordInput.fillField(password)
    this.submitButton.click()
  }

  loginAsAdmin() {
    const { email, password } = this.credentials.admin
    this.goto()
    this.login(email, password)
    cy.location('pathname').should('eq', '/admin')
  }

  loginAsReceptionist() {
    const { email, password } = this.credentials.receptionist
    this.goto()
    this.login(email, password)
    cy.location('pathname').should('eq', '/admin')
  }
}

module.exports = { AdminLoginPage }
