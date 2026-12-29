const fs = require('fs')
const path = require('path')
const { defineConfig } = require('cypress')
const dotenv = require('dotenv')
const { beforeRunHook, afterRunHook } = require('cypress-mochawesome-reporter/lib')
const { dbTasks, closeDb } = require('./cypress/support/tasks/db')
const { saveRunSummary } = require('./scripts/ci-summary')

dotenv.config({ path: path.resolve(__dirname, '.env') })

module.exports = defineConfig({
  reporter: 'cypress-multi-reporters',
  reporterOptions: {
    configFile: 'reporter-config.json',
  },
  e2e: {
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    viewportWidth: 1280,
    viewportHeight: 720,
    scrollBehavior: 'center',
    defaultCommandTimeout: 10000,
    requestTimeout: 15000,
    responseTimeout: 15000,
    pageLoadTimeout: 60000,
    video: false,
    screenshotOnRunFailure: true,
    retries: {
      runMode: process.env.CI ? 2 : 0,
      openMode: 0,
    },
    env: {
      API_BASE_URL: process.env.API_BASE_URL || '',
      HOTEL_TIMEZONE: process.env.HOTEL_TIMEZONE || 'America/Sao_Paulo',
      ADMIN_EMAIL: process.env.ADMIN_EMAIL || '',
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
      RECEPTIONIST_EMAIL: process.env.RECEPTIONIST_EMAIL || '',
      RECEPTIONIST_PASSWORD: process.env.RECEPTIONIST_PASSWORD || '',
      INACTIVE_USER_EMAIL: process.env.INACTIVE_USER_EMAIL || '',
      INACTIVE_USER_PASSWORD: process.env.INACTIVE_USER_PASSWORD || '',
    },
    setupNodeEvents(on, config) {
      on('before:run', async (details) => {
        fs.rmSync(path.resolve(__dirname, 'reports', 'junit'), { recursive: true, force: true })
        await beforeRunHook(details)
      })

      on('task', dbTasks)

      on('after:run', async (results) => {
        try {
          if (results && Array.isArray(results.runs)) {
            saveRunSummary(results)
          }
          await afterRunHook()
        } finally {
          await closeDb()
        }
      })

      return config
    },
  },
})
