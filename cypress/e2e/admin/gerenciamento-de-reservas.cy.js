const { app } = require('../../support/app')
const { daysFromToday } = require('../../support/helpers')

describe('Gestão administrativa de reservas', () => {
  it('Pesquisar e filtrar reservas por status e dados do hóspede', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(15),
            checkOut: daysFromToday(17),
            nights: 2,
            status: 'pending',
          })
          .then((pendingRes) => {
            app.db
              .createReservation({
                roomId: room.id,
                customerId: customer.id,
                checkIn: daysFromToday(20),
                checkOut: daysFromToday(22),
                nights: 2,
                status: 'confirmed',
              })
              .then((confirmedRes) => {
                app.adminLogin.loginAsAdmin()
                app.adminReservations.goto()

                app.adminReservations.filterBy('pending', customer.email)

                app.adminReservations.reservationRow(pendingRes.code).should('be.visible')
                app.adminReservations.reservationRow(confirmedRes.code).should('not.exist')
              })
          })
      })
    })
  })

  it('Cancelar reserva confirmada liberando disponibilidade e registrando histórico', () => {
    const checkIn = daysFromToday(25)
    const checkOut = daysFromToday(27)

    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn,
            checkOut,
            nights: 2,
            status: 'confirmed',
          })
          .then((reservation) => {
            app.adminLogin.loginAsReceptionist()
            app.adminReservations.goto()

            app.adminReservations.openDetails(reservation.code)
            app.adminReservations.changeStatusInModal('cancelled', 'Solicitação do hóspede')

            app.adminReservations
              .reservationStatus(reservation.code)
              .should('contain.text', 'Cancelada')
            app.adminReservations.modalHistory.should('contain.text', 'Solicitação do hóspede')

            app.roomDetails.goto(room.slug)
            app.roomDetails.checkAvailability(checkIn, checkOut, 2)
            app.roomDetails.availabilityStatus.should('contain.text', 'disponível')
          })
      })
    })
  })

  it('Concluir reserva confirmada cuja data de check-in já foi atingida', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(-2),
            checkOut: daysFromToday(0),
            nights: 2,
            status: 'confirmed',
          })
          .then((reservation) => {
            app.adminLogin.loginAsAdmin()
            app.adminReservations.goto()

            app.adminReservations.openDetails(reservation.code)
            app.adminReservations.changeStatusInModal('completed', 'Check-out realizado')

            app.adminReservations
              .reservationStatus(reservation.code)
              .should('contain.text', 'Concluída')
          })
      })
    })
  })

  it('Impedir transições de status proibidas na máquina de estados', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(30),
            checkOut: daysFromToday(32),
            nights: 2,
            status: 'pending',
          })
          .then((pendingRes) => {
            app.db
              .createReservation({
                roomId: room.id,
                customerId: customer.id,
                checkIn: daysFromToday(35),
                checkOut: daysFromToday(37),
                nights: 2,
                status: 'confirmed',
              })
              .then((confirmedFutureRes) => {
                app.db
                  .createReservation({
                    roomId: room.id,
                    customerId: customer.id,
                    checkIn: daysFromToday(40),
                    checkOut: daysFromToday(42),
                    nights: 2,
                    status: 'cancelled',
                  })
                  .then((cancelledRes) => {
                    app.adminLogin.loginAsAdmin()

                    cy.apiRequest({
                      method: 'PATCH',
                      url: `/api/reservations/${pendingRes.id}`,
                      body: { status: 'confirmed' },
                    }).then((response) => {
                      expect(response.status).to.eq(422)
                    })

                    cy.apiRequest({
                      method: 'PATCH',
                      url: `/api/reservations/${confirmedFutureRes.id}`,
                      body: { status: 'completed' },
                    }).then((response) => {
                      expect(response.status).to.eq(422)
                    })

                    cy.apiRequest({
                      method: 'PATCH',
                      url: `/api/reservations/${cancelledRes.id}`,
                      body: { status: 'confirmed' },
                    }).then((response) => {
                      expect(response.status).to.eq(422)
                    })
                  })
              })
          })
      })
    })
  })

  it('Controlar exclusão de reservas por status e perfil', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(45),
            checkOut: daysFromToday(47),
            nights: 2,
            status: 'pending',
          })
          .then((pendingRes) => {
            app.db
              .createReservation({
                roomId: room.id,
                customerId: customer.id,
                checkIn: daysFromToday(50),
                checkOut: daysFromToday(52),
                nights: 2,
                status: 'confirmed',
              })
              .then((confirmedRes) => {
                app.adminLogin.loginAsReceptionist()
                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/reservations/${pendingRes.id}`,
                }).then((response) => {
                  expect(response.status).to.eq(403)
                })

                app.adminDashboard.logout()
                cy.location('pathname').should('match', /\/admin\/login/)
                app.adminLogin.loginAsAdmin()

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/reservations/${confirmedRes.id}`,
                }).then((response) => {
                  expect(response.status).to.eq(409)
                })

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/reservations/${pendingRes.id}`,
                }).then((response) => {
                  expect(response.status).to.eq(204)
                })
              })
          })
      })
    })
  })

  it('Permitir edição de dados da hospedagem apenas em reservas pendentes', () => {
    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(55),
            checkOut: daysFromToday(57),
            nights: 2,
            status: 'pending',
          })
          .then((pendingRes) => {
            app.db
              .createReservation({
                roomId: room.id,
                customerId: customer.id,
                checkIn: daysFromToday(60),
                checkOut: daysFromToday(62),
                nights: 2,
                status: 'confirmed',
              })
              .then((confirmedRes) => {
                app.adminLogin.loginAsAdmin()

                cy.apiRequest({
                  method: 'PUT',
                  url: `/api/reservations/${pendingRes.id}`,
                  body: {
                    roomId: room.id,
                    checkIn: daysFromToday(56),
                    checkOut: daysFromToday(58),
                    guests: 2,
                  },
                }).then((response) => {
                  expect(response.status).to.eq(200)
                })

                cy.apiRequest({
                  method: 'PUT',
                  url: `/api/reservations/${confirmedRes.id}`,
                  body: {
                    roomId: room.id,
                    checkIn: daysFromToday(61),
                    checkOut: daysFromToday(63),
                    guests: 2,
                  },
                }).then((response) => {
                  expect(response.status).to.eq(422)
                })
              })
          })
      })
    })
  })
})
