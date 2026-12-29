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
