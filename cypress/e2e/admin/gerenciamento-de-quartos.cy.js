const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('Gerenciamento de quartos do hotel', () => {
  it('Cadastrar novo quarto ativo e disponibilizá-lo no catálogo público', () => {
    const roomName = `Suíte Admin QA ${uniqueId()}`
    app.db.trackCleanup(() => app.db.deleteRoomByName(roomName))

    app.adminLogin.loginAsAdmin()
    app.adminRooms.goto()

    app.adminRooms.createRoomViaModal({
      name: roomName,
      category: 'suite',
      pricePerNight: 890,
      capacity: 2,
      sizeM2: 45,
      bedType: 'Cama King Size',
      shortDescription: 'Suíte criada via gestão administrativa para teste E2E.',
      description:
        'Suíte ampla criada na área administrativa para validar integração imediata com o catálogo público.',
      imageUrl:
        'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
    })

    cy.contains('td', roomName).should('be.visible')

    app.catalog.goto()
    app.catalog.roomHeading(roomName).should('be.visible')
  })

  it('Desativar quarto existente removendo-o do catálogo público', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.adminLogin.loginAsAdmin()
      app.adminRooms.goto()

      app.adminRooms.toggleButton(room.slug).click()
      app.adminRooms.roomStatus(room.slug).should('contain.text', 'Inativo')

      app.catalog.goto()
      app.catalog.roomHeading(room.name).should('not.exist')
    })
  })

  it('Excluir quarto sem reservas vinculadas', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.adminLogin.loginAsAdmin()
      app.adminRooms.goto()

      app.adminRooms.deleteRoomConfirmingDialog(room.slug)
      app.adminRooms.roomRow(room.slug).should('not.exist')
    })
  })

  it('Impedir exclusão de quarto com reservas vinculadas', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(20),
            checkOut: daysFromToday(22),
            nights: 2,
            status: 'confirmed',
          })
          .then(() => {
            app.adminLogin.loginAsAdmin()
            app.adminRooms.goto()

            app.adminRooms.deleteRoomConfirmingDialog(room.slug)

            app.adminRooms.feedbackAlert.should('be.visible')
            app.adminRooms.roomRow(room.slug).should('be.visible')
          })
      })
    })
  })

  it('Impedir Recepcionista de gerenciar quartos', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.adminLogin.loginAsReceptionist()

      cy.apiRequest({
        method: 'DELETE',
        url: `/api/rooms/${room.id}`,
      }).then((response) => {
        expect(response.status).to.eq(403)
      })
    })
  })
})
