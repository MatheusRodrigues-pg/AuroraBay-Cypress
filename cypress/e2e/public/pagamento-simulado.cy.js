const { app } = require('../../support/app')
const { daysFromToday } = require('../../support/helpers')

describe('Pagamento simulado de reserva', () => {
  it('Confirmar reserva após pagamento aprovado — cartão de crédito válido em 1x', () => {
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
            app.payment.goto(reservation.code)
            app.payment.payWithCreditCard({
              number: '4111111111111111',
              holderName: 'MARIA QA',
              expiry: '12/29',
              cvv: '123',
              installments: 1,
            })

            cy.location('pathname').should('eq', `/confirmation/${reservation.code}`)

            app.db.findReservationByCode(reservation.code).then((updated) => {
              expect(updated.status).to.eq('confirmed')
            })

            app.db.findPaymentsByReservationId(reservation.id).then((payments) => {
              expect(payments[0].status).to.eq('approved')
              expect(Number(payments[0].amount)).to.eq(1000)
            })
          })
      })
    })
  })

  it('Confirmar reserva após pagamento aprovado — PIX com resultado aprovado', () => {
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
            app.payment.goto(reservation.code)
            app.payment.payWithPix('approved')

            cy.location('pathname').should('eq', `/confirmation/${reservation.code}`)

            app.db.findReservationByCode(reservation.code).then((updated) => {
              expect(updated.status).to.eq('confirmed')
            })

            app.db.findPaymentsByReservationId(reservation.id).then((payments) => {
              expect(payments[0].status).to.eq('approved')
              expect(Number(payments[0].amount)).to.eq(1000)
            })
          })
      })
    })
  })

  it('Calcular corretamente o valor parcelado com acréscimo de 10% — cartão em 2x', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(21),
            checkOut: daysFromToday(23),
            nights: 2,
            pricePerNight: 500,
            status: 'pending',
          })
          .then((reservation) => {
            app.payment.goto(reservation.code)
            app.payment.fillCreditCard({
              number: '4111111111111111',
              holderName: 'MARIA QA',
              expiry: '12/29',
              cvv: '123',
              installments: 2,
            })

            app.payment.totalAmount.should('contain.text', '1.100,00')
            app.payment.submitButton.click()
            cy.location('pathname').should('eq', `/confirmation/${reservation.code}`)

            app.db.findPaymentsByReservationId(reservation.id).then((payments) => {
              expect(Number(payments[0].amount)).to.eq(1100)
            })
          })
      })
    })
  })

  it('Calcular corretamente o valor parcelado com acréscimo de 10% — cartão em 11x', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(24),
            checkOut: daysFromToday(26),
            nights: 2,
            pricePerNight: 500,
            status: 'pending',
          })
          .then((reservation) => {
            app.payment.goto(reservation.code)
            app.payment.fillCreditCard({
              number: '4111111111111111',
              holderName: 'MARIA QA',
              expiry: '12/29',
              cvv: '123',
              installments: 11,
            })

            app.payment.totalAmount.should('contain.text', '1.100,00')
            app.payment.submitButton.click()
            cy.location('pathname').should('eq', `/confirmation/${reservation.code}`)

            app.db.findPaymentsByReservationId(reservation.id).then((payments) => {
              expect(Number(payments[0].amount)).to.eq(1100)
            })
          })
      })
    })
  })

  it('Manter reserva pendente após recusa de pagamento e permitir nova tentativa aprovada', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(27),
            checkOut: daysFromToday(29),
            nights: 2,
            pricePerNight: 500,
            status: 'pending',
          })
          .then((reservation) => {
            app.payment.goto(reservation.code)
            app.payment.payWithCreditCard({
              number: '4000000000000002',
              holderName: 'MARIA QA',
              expiry: '12/29',
              cvv: '123',
              installments: 1,
            })

            app.payment.declinedAlert.should('be.visible')
            app.db.findReservationByCode(reservation.code).then((afterDecline) => {
              expect(afterDecline.status).to.eq('pending')
            })

            app.payment.payWithCreditCard({
              number: '4111111111111111',
              holderName: 'MARIA QA',
              expiry: '12/29',
              cvv: '123',
              installments: 1,
            })

            cy.location('pathname').should('eq', `/confirmation/${reservation.code}`)
            app.db.findReservationByCode(reservation.code).then((afterApprove) => {
              expect(afterApprove.status).to.eq('confirmed')
            })
          })
      })
    })
  })

  it('Manter reserva pendente quando o pagamento via PIX ficar pendente', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(30),
            checkOut: daysFromToday(32),
            nights: 2,
            pricePerNight: 500,
            status: 'pending',
          })
          .then((reservation) => {
            app.payment.goto(reservation.code)
            app.payment.payWithPix('pending')

            app.payment.pendingAlert.should('be.visible')
            app.db.findReservationByCode(reservation.code).then((updated) => {
              expect(updated.status).to.eq('pending')
            })
          })
      })
    })
  })

  it('Rejeitar pagamento com cartão expirado mantendo reserva pendente', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(33),
            checkOut: daysFromToday(35),
            nights: 2,
            pricePerNight: 500,
            status: 'pending',
          })
          .then((reservation) => {
            app.payment.goto(reservation.code)
            app.payment.payWithCreditCard({
              number: '4111111111111111',
              holderName: 'MARIA QA',
              expiry: '01/20',
              cvv: '123',
              installments: 1,
            })

            app.payment.errorAlert.should('be.visible')
            app.db.findReservationByCode(reservation.code).then((updated) => {
              expect(updated.status).to.eq('pending')
            })
          })
      })
    })
  })

  it('Impedir pagamento da segunda reserva pendente em disputa pelo mesmo período', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customerA) => {
        app.db.createCustomer().then((customerB) => {
          app.db
            .createReservation({
              roomId: room.id,
              customerId: customerA.id,
              checkIn: daysFromToday(36),
              checkOut: daysFromToday(38),
              nights: 2,
              status: 'confirmed',
            })
            .then(() => {
              app.db
                .createReservation({
                  roomId: room.id,
                  customerId: customerB.id,
                  checkIn: daysFromToday(36),
                  checkOut: daysFromToday(38),
                  nights: 2,
                  status: 'pending',
                })
                .then((reservationB) => {
                  app.payment.goto(reservationB.code)
                  app.payment.payWithPix('approved')

                  app.payment.errorAlert
                    .should('be.visible')
                    .invoke('text')
                    .should('match', /reservado por outro hóspede|indisponível/i)

                  app.db.findReservationByCode(reservationB.code).then((updatedB) => {
                    expect(updatedB.status).to.eq('pending')
                  })
                })
            })
        })
      })
    })
  })

  it('Impedir pagamento de reserva já confirmada', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2 }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(40),
            checkOut: daysFromToday(42),
            nights: 2,
            status: 'confirmed',
          })
          .then((reservation) => {
            app.payment.goto(reservation.code)

            app.payment.notPayableAlert.should('be.visible')
          })
      })
    })
  })
})
