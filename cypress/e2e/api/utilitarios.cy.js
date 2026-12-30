describe('API — Utilitários e Saúde (/api/health)', () => {
  it('Verificar saúde da API e conexão com o PostgreSQL', () => {
    cy.apiRequest({
      method: 'GET',
      url: '/api/health',
    }).then((res) => {
      expect(res.status).to.eq(200)
      expect(res.body.success).to.eq(true)
      expect(res.body.data.status).to.eq('ok')
      expect(res.body.data.database).to.eq('connected')
    })
  })

  // Cenários dependentes da variável de ambiente ALLOW_TEST_RESET e destrutivos no banco compartilhado
  it.skip('Recarregar massa de testes quando ALLOW_TEST_RESET=true', () => {
    cy.apiRequest({
      method: 'POST',
      url: '/api/test/reset',
    }).then((res) => {
      expect(res.status).to.eq(200)
      expect(res.body.success).to.eq(true)
    })
  })

  it.skip('Bloquear reset de massa quando ALLOW_TEST_RESET=false', () => {
    cy.apiRequest({
      method: 'POST',
      url: '/api/test/reset',
    }).then((res) => {
      expect(res.status).to.eq(403)
      expect(res.body.success).to.eq(false)
    })
  })
})
