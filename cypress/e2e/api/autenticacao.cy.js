describe('API — Autenticação JWT e RBAC (/api/auth)', () => {
  it('Autenticar com credenciais válidas e validar contrato do token JWT em /api/auth/me', () => {
    cy.apiRequest({
      method: 'POST',
      url: '/api/auth/login',
      body: {
        email: Cypress.env('ADMIN_EMAIL'),
        password: Cypress.env('ADMIN_PASSWORD'),
      },
    }).then((loginRes) => {
      expect(loginRes.status).to.eq(200)
      expect(loginRes.body.success).to.eq(true)
      expect(loginRes.body.data).to.include.keys('token', 'user', 'tokenType', 'expiresIn')

      const { token } = loginRes.body.data

      cy.apiRequest({
        method: 'GET',
        url: '/api/auth/me',
        headers: { Authorization: `Bearer ${token}` },
      }).then((meRes) => {
        expect(meRes.status).to.eq(200)
        expect(meRes.body.success).to.eq(true)
        expect(meRes.body.data.email).to.eq(Cypress.env('ADMIN_EMAIL'))
        expect(meRes.body.data.role).to.eq('admin')
      })
    })
  })

  it('Rejeitar login com payload inválido, credenciais incorretas ou usuário inativo', () => {
    const casos = [
      {
        body: { email: 'invalido', password: '' },
        status: 400,
        code: 'VALIDATION_ERROR',
      },
      {
        body: { email: Cypress.env('ADMIN_EMAIL'), password: 'SenhaErrada@999' },
        status: 401,
        code: 'INVALID_CREDENTIALS',
      },
      {
        body: { email: 'nao.existe@aurorabay.com', password: 'QualquerSenha@123' },
        status: 401,
        code: 'INVALID_CREDENTIALS',
      },
      {
        body: {
          email: Cypress.env('INACTIVE_USER_EMAIL'),
          password: Cypress.env('INACTIVE_USER_PASSWORD'),
        },
        status: 403,
        code: 'USER_INACTIVE',
      },
    ]

    casos.forEach((caso) => {
      cy.apiRequest({
        method: 'POST',
        url: '/api/auth/login',
        body: caso.body,
      }).then((res) => {
        expect(res.status).to.eq(caso.status)
        expect(res.body.success).to.eq(false)
        expect(res.body.error.code).to.eq(caso.code)
      })
    })
  })

  it('Rejeitar acesso a endpoints protegidos sem token ou com token inválido', () => {
    const rotasSemToken = [
      '/api/auth/me',
      '/api/admin/dashboard',
      '/api/customers',
      '/api/payments',
    ]

    rotasSemToken.forEach((url) => {
      cy.apiRequest({ method: 'GET', url }).then((res) => {
        expect(res.status).to.eq(401)
        expect(res.body.success).to.eq(false)
        expect(res.body.error.code).to.eq('UNAUTHORIZED')
      })
    })

    const tokensInvalidos = [
      'token-malformado',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImV4cCI6MTAwMDAwMDAwMH0.assinatura-invalida',
    ]

    tokensInvalidos.forEach((token) => {
      cy.apiRequest({
        method: 'GET',
        url: '/api/auth/me',
        headers: { Authorization: `Bearer ${token}` },
      }).then((res) => {
        expect(res.status).to.eq(401)
        expect(res.body.success).to.eq(false)
        expect(res.body.error.code).to.eq('INVALID_TOKEN')
      })
    })
  })

  it('Limpar cookie de sessão via endpoint de logout', () => {
    cy.apiRequest({
      method: 'POST',
      url: '/api/auth/logout',
    }).then((res) => {
      expect(res.status).to.eq(200)
      expect(res.body.success).to.eq(true)
    })
  })
})
