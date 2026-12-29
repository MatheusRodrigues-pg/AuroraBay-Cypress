const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('Visualização do comprovante da reserva', () => {
  it('Exibir comprovante completo para reserva confirmada', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(15),
            checkOut: daysFromToday(17),
            nights: 2,
            pricePerNight: 500,
            status: 'confirmed',
          })
          .then((reservation) => {
            app.db
              .createPayment({
                reservationId: reservation.id,
                status: 'approved',
                amount: 1000,
              })
              .then((payment) => {
                app.confirmation.goto(reservation.code)

                app.confirmation.reservationCode.should('have.text', reservation.code)
                app.confirmation.reservationStatus.should('contain.text', 'Confirmada')
                app.confirmation.paymentStatus.should('contain.text', 'Aprovado')
                app.confirmation.roomName.should('have.text', room.name)
                app.confirmation.customerName.should('have.text', customer.name)
                app.confirmation.transactionId.should('have.text', payment.transaction_id)
              })
          })
      })
    })
  })

  it('Exibir opção de pagamento no comprovante de reserva pendente', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(18),
            checkOut: daysFromToday(20),
            nights: 2,
            pricePerNight: 500,
            status: 'pending',
          })
          .then((reservation) => {
            app.confirmation.goto(reservation.code)

            app.confirmation.reservationCode.should('have.text', reservation.code)
            app.confirmation.reservationStatus.should('contain.text', 'Pendente')
            app.confirmation.payNowButton.should('be.visible')
          })
      })
    })
  })

  it('Informar quando o código do comprovante não existir', () => {
    app.confirmation.goto(`AUR-${uniqueId().slice(0, 6).toUpperCase()}`, {
      failOnStatusCode: false,
    })

    cy.contains(/404|não encontrad/i).should('be.visible')
  })
})
