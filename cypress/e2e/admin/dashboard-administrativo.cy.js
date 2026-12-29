const { app } = require('../../support/app')
const { daysFromToday } = require('../../support/helpers')

describe('Indicadores operacionais no dashboard administrativo', () => {
  it('Atualizar indicadores após confirmação de nova reserva', () => {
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
            status: 'pending',
          })
          .then((reservation) => {
            app.adminLogin.loginAsAdmin()
            app.adminDashboard.recentRow(reservation.code).should('contain.text', 'Pendente')

            app.payment.goto(reservation.code)
            app.payment.payWithPix('approved')
            cy.location('pathname').should('eq', `/confirmation/${reservation.code}`)

            app.adminDashboard.goto()

            app.adminDashboard.getConfirmedCount().should('be.at.least', 1)
            app.adminDashboard.kpiRevenue.should('be.visible')
            app.adminDashboard.recentRow(reservation.code).should('contain.text', 'Confirmada')
          })
      })
    })
  })

  it('Recalcular indicadores após cancelamento de reserva confirmada', () => {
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
            status: 'confirmed',
          })
          .then((reservation) => {
            app.db.createPayment({
              reservationId: reservation.id,
              status: 'approved',
              amount: 1000,
            })

            app.adminLogin.loginAsAdmin()
            app.adminDashboard.recentRow(reservation.code).should('contain.text', 'Confirmada')

            app.adminReservations.goto()
            app.adminReservations.searchInput.fillField(reservation.code)
            app.adminReservations.openDetails(reservation.code)
            app.adminReservations.changeStatusInModal('cancelled', 'Cancelamento teste dashboard')
            app.adminReservations
              .reservationStatus(reservation.code)
              .should('contain.text', 'Cancelada')

            app.adminDashboard.goto()

            app.adminDashboard.getCancelledCount().should('be.at.least', 1)
            app.adminDashboard.kpiRevenue.should('be.visible')
            app.adminDashboard.recentRow(reservation.code).should('contain.text', 'Cancelada')
          })
      })
    })
  })
})
