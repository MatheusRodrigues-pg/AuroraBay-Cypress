const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('Exploração e filtragem do catálogo de quartos', () => {
  it('Pesquisar quartos ignorando acentos e maiúsculas ou minúsculas', () => {
    const suffix = uniqueId()

    app.db
      .createRoom({
        name: `Suíte Teste QA ${suffix}`,
        isActive: true,
      })
      .then((room) => {
        app.catalog.goto()
        app.catalog.searchByText(`suite teste qa ${suffix}`)

        app.catalog.roomHeading(room.name).should('be.visible')
      })
  })

  it('Filtrar quartos por comodidade, capacidade e disponibilidade no período', () => {
    const checkIn = daysFromToday(15)
    const checkOut = daysFromToday(17)

    app.db.createAmenity().then((amenity) => {
      app.db.createRoom({ capacity: 4, isActive: true }).then((availableRoom) => {
        app.db.createRoom({ capacity: 4, isActive: true }).then((bookedRoom) => {
          app.db.createRoom({ capacity: 2, isActive: true }).then((smallRoom) => {
            app.db.createCustomer().then((customer) => {
              app.db.linkRoomAmenity(availableRoom.id, amenity.id)
              app.db.linkRoomAmenity(bookedRoom.id, amenity.id)
              app.db.linkRoomAmenity(smallRoom.id, amenity.id)

              app.db
                .createReservation({
                  roomId: bookedRoom.id,
                  customerId: customer.id,
                  checkIn,
                  checkOut,
                  guests: 4,
                  nights: 2,
                  status: 'confirmed',
                })
                .then(() => {
                  app.catalog.goto()
                  app.catalog.selectAmenity(amenity.name)
                  app.catalog.filterByGuests(4)
                  app.catalog.filterByPeriod(checkIn, checkOut, true)

                  app.catalog.roomHeading(availableRoom.name).should('be.visible')
                  app.catalog.roomHeading(bookedRoom.name).should('not.exist')
                  app.catalog.roomHeading(smallRoom.name).should('not.exist')
                })
            })
          })
        })
      })
    })
  })

  it('Limpar filtros quando nenhuma acomodação atender aos critérios', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.catalog.goto()
      app.catalog.searchByText(`quarto-inexistente-${uniqueId()}`)

      app.catalog.emptyState.should('be.visible')

      app.catalog.clearEmptyFiltersButton.click()

      app.catalog.searchInput.should('have.value', '')
      app.catalog.roomHeading(room.name).should('be.visible')
    })
  })

  it('Ocultar quartos inativos do catálogo público', () => {
    app.db.createRoom({ isActive: true }).then((activeRoom) => {
      app.db.createRoom({ isActive: false }).then((inactiveRoom) => {
        app.catalog.goto()

        app.catalog.roomHeading(activeRoom.name).should('be.visible')
        app.catalog.roomHeading(inactiveRoom.name).should('not.exist')
      })
    })
  })

  it('Rejeitar filtro de faixa de preço inconsistente', () => {
    app.catalog.goto()
    app.catalog.filterByPriceRange(1000, 500)

    app.catalog.errorAlert.should('be.visible').and('contain.text', 'Dados inválidos')
  })
})
