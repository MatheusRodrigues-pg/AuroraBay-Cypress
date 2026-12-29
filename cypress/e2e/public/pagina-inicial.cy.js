const { app } = require('../../support/app')
const { daysFromToday } = require('../../support/helpers')

describe('Busca rápida de acomodações na página inicial', () => {
  it('Buscar quartos com período válido a partir da página inicial', () => {
    const checkIn = daysFromToday(10)
    const checkOut = daysFromToday(12)

    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.home.goto()
      app.home.searchRooms(checkIn, checkOut, 2)

      cy.location('pathname').should('match', /\/rooms/)
      app.catalog.checkInInput.should('have.value', checkIn)
      app.catalog.checkOutInput.should('have.value', checkOut)
      app.catalog.guestsSelect.should('have.value', '2')
      app.catalog.roomHeading(room.name).should('be.visible')
    })
  })

  it('Impedir busca rápida com datas inválidas — check-in ontem e check-out amanhã', () => {
    app.home.goto()
    app.home.searchRooms(daysFromToday(-1), daysFromToday(1), 2)

    app.home.getFieldValidationMessage('checkIn').should('not.eq', '')
    cy.location('pathname').should('eq', '/')
  })

  it('Impedir busca rápida com datas inválidas — check-in e check-out no mesmo dia', () => {
    const sameDay = daysFromToday(5)

    app.home.goto()
    app.home.searchRooms(sameDay, sameDay, 2)

    app.home.getFieldValidationMessage('checkOut').should('not.eq', '')
    cy.location('pathname').should('eq', '/')
  })

  it('Impedir busca rápida com datas inválidas — check-out anterior ao check-in', () => {
    app.home.goto()
    app.home.searchRooms(daysFromToday(6), daysFromToday(5), 2)

    app.home.getFieldValidationMessage('checkOut').should('not.eq', '')
    cy.location('pathname').should('eq', '/')
  })

  it('Exibir página inicial quando não houver quartos ativos', () => {
    app.db.deactivateAllRooms().then(() => {
      app.home.goto()

      app.home.heroHeading.should('be.visible')
      app.home.searchButton.should('be.visible')
      app.home.featuredRoomCards.should('have.length', 0)
    })
  })
})
