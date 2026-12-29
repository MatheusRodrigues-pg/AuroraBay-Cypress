const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('Consulta de detalhes e disponibilidade do quarto', () => {
  it('Calcular valor total e confirmar disponibilidade em período livre', () => {
    app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true }).then((room) => {
      app.roomDetails.goto(room.slug)
      app.roomDetails.checkAvailability(daysFromToday(20), daysFromToday(23), 2)

      app.roomDetails.availabilityStatus.should('contain.text', 'disponível')
      app.roomDetails.totalAmount.should('contain.text', '1.500,00')
      app.roomDetails.reserveButton.should('be.enabled')
    })
  })

  it('Permitir reserva quando o check-in coincide com o check-out de outra reserva confirmada', () => {
    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(25),
            checkOut: daysFromToday(28),
            nights: 3,
            status: 'confirmed',
          })
          .then(() => {
            app.roomDetails.goto(room.slug)
            app.roomDetails.checkAvailability(daysFromToday(28), daysFromToday(30), 2)

            app.roomDetails.availabilityStatus.should('contain.text', 'disponível')
            app.roomDetails.reserveButton.should('be.enabled')
          })
      })
    })
  })

  it('Manter quarto disponível quando existir apenas reserva pendente no mesmo período', () => {
    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(31),
            checkOut: daysFromToday(34),
            nights: 3,
            status: 'pending',
          })
          .then(() => {
            app.roomDetails.goto(room.slug)
            app.roomDetails.checkAvailability(daysFromToday(31), daysFromToday(34), 2)

            app.roomDetails.availabilityStatus.should('contain.text', 'disponível')
            app.roomDetails.reserveButton.should('be.enabled')
          })
      })
    })
  })

  it('Aceitar quantidade de hóspedes no limite da capacidade anunciada da Suíte Romântica com Hidromassagem', () => {
    app.roomDetails.goto('suite-romantica-hidro')
    app.roomDetails.checkAvailability(daysFromToday(60), daysFromToday(62), 2)

    app.roomDetails.availabilityStatus.should('contain.text', 'disponível')
    app.roomDetails.reserveButton.should('be.enabled')
  })

  it('Impedir reserva quando o período se sobrepõe a uma reserva confirmada', () => {
    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(35),
            checkOut: daysFromToday(38),
            nights: 3,
            status: 'confirmed',
          })
          .then(() => {
            app.roomDetails.goto(room.slug)
            app.roomDetails.checkAvailability(daysFromToday(37), daysFromToday(40), 2)

            app.roomDetails.availabilityStatus.invoke('text').should('match', /indisponível/i)
            app.roomDetails.reserveButton.should('be.disabled')
          })
      })
    })
  })

  it('Impedir reserva quando a quantidade de hóspedes ultrapassa a capacidade do quarto', () => {
    app.db.createRoom({ capacity: 2, isActive: true }).then((room) => {
      app.roomDetails.goto(room.slug)
      app.roomDetails.checkAvailability(daysFromToday(41), daysFromToday(43), 3)

      app.roomDetails.availabilityStatus.invoke('text').should('match', /capacidade/i)
      app.roomDetails.reserveButton.should('be.disabled')
    })
  })

  it('Impedir reserva ao acessar detalhes de um quarto inativo', () => {
    app.db.createRoom({ capacity: 2, isActive: false }).then((room) => {
      app.roomDetails.goto(room.slug)

      cy.contains(/quarto inativo/i).should('be.visible')
      app.roomDetails.reserveButton.should('be.disabled')
    })
  })

  it('Informar quando o quarto consultado não existir', () => {
    app.roomDetails.goto(`quarto-inexistente-${uniqueId()}`, { failOnStatusCode: false })

    cy.contains(/404|não encontrad/i).should('be.visible')
  })
})
