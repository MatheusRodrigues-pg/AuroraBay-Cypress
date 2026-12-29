const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('Criação de reserva de hospedagem', () => {
  it('Criar reserva válida com cálculo automático e status inicial pendente', () => {
    const email = `qa.booking.${uniqueId()}@example.com`

    app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true }).then((room) => {
      app.db.trackCleanup(() => app.db.deleteCustomerByEmail(email))

      app.booking.goto(room.id, daysFromToday(15), daysFromToday(17), 2)
      app.booking.summaryTotal.should('contain.text', '1.000,00')

      app.booking.submitBooking({
        name: 'Maria Clara QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      })

      cy.url()
        .should('match', /\/payment\/AUR-[A-Z0-9]{6}/)
        .then((url) => {
          const createdCode = url.split('/payment/')[1]
          app.db.trackCleanup(() => app.db.deleteReservationByCode(createdCode))

          app.db.findReservationByCode(createdCode).then((reservation) => {
            expect(reservation).to.not.be.null
            expect(reservation.status).to.eq('pending')
            expect(Number(reservation.total_amount)).to.eq(1000)

            app.db.findHistoryByReservationId(reservation.id).then((history) => {
              expect(history.length).to.be.at.least(1)
            })
          })
        })
    })
  })

  it('Vincular nova reserva ao cliente existente pelo mesmo e-mail', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer({ name: 'Cliente Antigo QA' }).then((customer) => {
        app.booking.goto(room.id, daysFromToday(18), daysFromToday(20), 2)
        app.booking.submitBooking({
          name: 'Cliente Atualizado QA',
          email: customer.email,
          phone: '11988887777',
          document: '52998224725',
        })

        cy.url()
          .should('match', /\/payment\/AUR-[A-Z0-9]{6}/)
          .then((url) => {
            const createdCode = url.split('/payment/')[1]
            app.db.trackCleanup(() => app.db.deleteReservationByCode(createdCode))

            app.db.findReservationByCode(createdCode).then((reservation) => {
              expect(reservation.customer_id).to.eq(customer.id)
            })

            app.db.findCustomerByEmail(customer.email).then((updatedCustomer) => {
              expect(updatedCustomer.name).to.eq('Cliente Atualizado QA')
            })
          })
      })
    })
  })

  it('Validar fronteiras de datas — hoje até amanhã (1 noite) cria reserva', () => {
    const email = `qa.boundary1.${uniqueId()}@example.com`

    app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true }).then((room) => {
      app.db.trackCleanup(() => app.db.deleteCustomerByEmail(email))

      app.booking.goto(room.id, daysFromToday(0), daysFromToday(1), 2)
      app.booking.submitBooking({
        name: 'Hóspede Hoje QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      })

      cy.url()
        .should('match', /\/payment\/AUR-[A-Z0-9]{6}/)
        .then((url) => {
          const createdCode = url.split('/payment/')[1]
          app.db.trackCleanup(() => app.db.deleteReservationByCode(createdCode))
        })
    })
  })

  it('Validar fronteiras de datas — 30 noites cria reserva e 31 noites é rejeitada', () => {
    const email = `qa.boundary30.${uniqueId()}@example.com`

    app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true }).then((room) => {
      app.db.trackCleanup(() => app.db.deleteCustomerByEmail(email))

      app.booking.goto(room.id, daysFromToday(10), daysFromToday(41), 2)
      app.booking.submitBooking({
        name: 'Hóspede Estadia QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      })

      app.booking.errorAlert.should('be.visible')
      cy.location('pathname').should('match', /\/booking/)

      app.booking.checkOutInput.fillField(daysFromToday(40))
      app.booking.submitButton.click()

      cy.url()
        .should('match', /\/payment\/AUR-[A-Z0-9]{6}/)
        .then((url) => {
          const createdCode = url.split('/payment/')[1]
          app.db.trackCleanup(() => app.db.deleteReservationByCode(createdCode))
        })
    })
  })

  it('Validar fronteiras de datas — antecedência de 365 dias aceita e 366 dias rejeitada', () => {
    const email = `qa.boundary365.${uniqueId()}@example.com`

    app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true }).then((room) => {
      app.db.trackCleanup(() => app.db.deleteCustomerByEmail(email))

      app.booking.goto(room.id, daysFromToday(366), daysFromToday(367), 2)
      app.booking.submitBooking({
        name: 'Hóspede Antecedência QA',
        email,
        phone: '11999998888',
        document: '52998224725',
      })

      app.booking.errorAlert.should('be.visible')
      cy.location('pathname').should('match', /\/booking/)

      app.booking.checkInInput.fillField(daysFromToday(365))
      app.booking.checkOutInput.fillField(daysFromToday(366))
      app.booking.submitButton.click()

      cy.url()
        .should('match', /\/payment\/AUR-[A-Z0-9]{6}/)
        .then((url) => {
          const createdCode = url.split('/payment/')[1]
          app.db.trackCleanup(() => app.db.deleteReservationByCode(createdCode))
        })
    })
  })

  it('Validar dados obrigatórios do responsável — CPF ausente e CPF inválido', () => {
    app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true }).then((room) => {
      app.booking.goto(room.id, daysFromToday(22), daysFromToday(24), 2)

      app.booking.submitBooking({
        name: 'Hóspede Sem CPF',
        email: `qa.nocpf.${uniqueId()}@example.com`,
        phone: '11999998888',
        document: '',
      })
      cy.contains('CPF é obrigatório').should('be.visible')
      cy.location('pathname').should('match', /\/booking/)

      app.booking.documentInput.fillField('11111111111')
      app.booking.submitButton.click()
      cy.contains('CPF inválido').should('be.visible')
      cy.location('pathname').should('match', /\/booking/)
    })
  })

  it('Impedir criação de reserva em período já confirmado para o quarto', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(25),
            checkOut: daysFromToday(27),
            nights: 2,
            status: 'confirmed',
          })
          .then(() => {
            app.booking.goto(room.id, daysFromToday(25), daysFromToday(27), 2)
            app.booking.submitBooking({
              name: 'Hóspede Conflito QA',
              email: `qa.conflict.${uniqueId()}@example.com`,
              phone: '11999998888',
              document: '52998224725',
            })

            app.booking.errorAlert
              .should('be.visible')
              .invoke('text')
              .should('match', /já possui reserva confirmada|indisponível/i)
            cy.location('pathname').should('match', /\/booking/)
          })
      })
    })
  })
})
