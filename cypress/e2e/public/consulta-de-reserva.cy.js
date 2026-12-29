const { app } = require('../../support/app')
const { daysFromToday } = require('../../support/helpers')

describe('Consulta pública de reserva por código', () => {
  it('Consultar reserva existente sem diferenciar maiúsculas e minúsculas', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(15),
            checkOut: daysFromToday(17),
            nights: 2,
            status: 'confirmed',
          })
          .then((reservation) => {
            app.db.createPayment({
              reservationId: reservation.id,
              status: 'approved',
              amount: 1000,
            })
            app.db.createStatusHistory({
              reservationId: reservation.id,
              fromStatus: null,
              toStatus: 'pending',
            })
            app.db.createStatusHistory({
              reservationId: reservation.id,
              fromStatus: 'pending',
              toStatus: 'confirmed',
            })

            app.reservationSearch.goto()
            app.reservationSearch.searchByCode(reservation.code.toLowerCase())

            app.reservationSearch.resultSection
              .should('be.visible')
              .and('contain.text', reservation.code)
              .and('contain.text', room.name)
              .and('contain.text', customer.name)
              .and('contain.text', 'Confirmada')
          })
      })
    })
  })

  it('Oferecer acesso ao pagamento ao consultar reserva pendente', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(18),
            checkOut: daysFromToday(20),
            nights: 2,
            status: 'pending',
          })
          .then((reservation) => {
            app.db.createPayment({
              reservationId: reservation.id,
              status: 'declined',
              amount: 1000,
              failureReason: 'Cartão recusado pela operadora',
            })

            app.reservationSearch.goto()
            app.reservationSearch.searchByCode(reservation.code)

            app.reservationSearch.resultSection
              .should('be.visible')
              .and('contain.text', 'Pendente')
              .and('contain.text', 'Recusado')
            cy.findByRole('link', { name: /pagamento/i }).should('be.visible')
          })
      })
    })
  })

  it('Informar quando o código consultado não corresponder a nenhuma reserva', () => {
    app.reservationSearch.goto()
    app.reservationSearch.searchByCode('AUR-000000')

    app.reservationSearch.errorAlert
      .should('be.visible')
      .invoke('text')
      .should('match', /nenhuma reserva encontrada/i)
  })

  it('Impedir consulta sem informar o código', () => {
    app.reservationSearch.goto()
    app.reservationSearch.submitButton.click()

    app.reservationSearch.errorAlert.should('be.visible')
  })
})
