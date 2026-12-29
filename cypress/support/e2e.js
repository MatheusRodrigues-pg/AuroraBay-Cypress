require('@testing-library/cypress/add-commands')
require('cypress-mochawesome-reporter/register')
require('./commands')

const { app } = require('./app')

afterEach(() => {
  app.db.cleanup()
})
