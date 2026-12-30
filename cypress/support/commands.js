const { apiUrl } = require('./helpers')

Cypress.Commands.add('getByQaId', (qaId, options) => {
  return cy.get(`[data-qa-id="${qaId}"]`, options)
})

Cypress.Commands.add('fillField', { prevSubject: 'element' }, (subject, value) => {
  const stringValue = value === null || value === undefined ? '' : String(value)
  if (stringValue === '') {
    return cy.wrap(subject).clear()
  }
  return cy.wrap(subject).clear().type(stringValue)
})

Cypress.Commands.add('apiRequest', (options) => {
  return cy.request({
    failOnStatusCode: false,
    ...options,
    url: apiUrl(options.url),
  })
})

Cypress.Commands.add('apiLogin', (role = 'admin') => {
  const credentials = {
    admin: {
      email: Cypress.env('ADMIN_EMAIL'),
      password: Cypress.env('ADMIN_PASSWORD'),
    },
    receptionist: {
      email: Cypress.env('RECEPTIONIST_EMAIL'),
      password: Cypress.env('RECEPTIONIST_PASSWORD'),
    },
  }

  return cy
    .apiRequest({
      method: 'POST',
      url: '/api/auth/login',
      body: credentials[role],
    })
    .then((res) => {
      expect(res.status).to.eq(200)
      return res.body.data.token
    })
})
