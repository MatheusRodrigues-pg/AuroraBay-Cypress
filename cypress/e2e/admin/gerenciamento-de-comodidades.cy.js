const { app } = require('../../support/app')
const { uniqueId } = require('../../support/helpers')

describe('Gerenciamento de comodidades', () => {
  it('Cadastrar comodidade associada a quartos e disponibilizá-la no catálogo público', () => {
    const amenityName = `Comodidade Admin QA ${uniqueId()}`
    app.db.trackCleanup(() => app.db.deleteAmenityByName(amenityName))

    app.db.createRoom({ isActive: true }).then((roomA) => {
      app.db.createRoom({ isActive: true }).then((roomB) => {
        app.adminLogin.loginAsAdmin()
        app.adminAmenities.goto()

        app.adminAmenities.createAmenity(amenityName, [roomA.slug, roomB.slug])

        cy.contains('td', amenityName).should('be.visible')

        app.catalog.goto()
        app.catalog.amenityCheckbox(amenityName).scrollIntoView().should('be.visible')
      })
    })
  })

  it('Excluir comodidade preservando os quartos associados', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createAmenity().then((amenity) => {
        app.db.linkRoomAmenity(room.id, amenity.id)

        app.adminLogin.loginAsAdmin()
        app.adminAmenities.goto()

        app.adminAmenities.deleteAmenityConfirmingDialog(amenity.slug)
        app.adminAmenities.amenityRow(amenity.slug).should('not.exist')

        app.catalog.goto()
        app.catalog.roomHeading(room.name).should('be.visible')
      })
    })
  })

  it('Impedir cadastro de comodidade com nome duplicado ignorando maiúsculas e minúsculas', () => {
    app.db.createAmenity({ name: `Sauna QA ${uniqueId()}` }).then((amenity) => {
      app.adminLogin.loginAsAdmin()
      app.adminAmenities.goto()

      app.adminAmenities.createAmenity(amenity.name.toLowerCase())

      cy.contains(/já existe|duplicad/i).should('be.visible')
    })
  })

  it('Impedir Recepcionista de gerenciar comodidades', () => {
    app.adminLogin.loginAsReceptionist()

    cy.apiRequest({
      method: 'POST',
      url: '/api/amenities',
      body: { name: `Proibida QA ${uniqueId()}` },
    }).then((response) => {
      expect(response.status).to.eq(403)
    })
  })
})
