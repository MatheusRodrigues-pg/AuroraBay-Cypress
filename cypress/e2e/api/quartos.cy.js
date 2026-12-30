const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('API — Quartos e Disponibilidade (/api/rooms)', () => {
  it('Exigir autenticação para listar quartos inativos com includeInactive=true', () => {
    app.db.createRoom({ isActive: false }).then((inactiveRoom) => {
      cy.apiRequest({
        method: 'GET',
        url: '/api/rooms?includeInactive=true',
      }).then((res) => {
        expect(res.status).to.eq(401)
        expect(res.body.error.code).to.eq('UNAUTHORIZED')
      })

      cy.apiLogin('admin').then((token) => {
        cy.apiRequest({
          method: 'GET',
          url: '/api/rooms?includeInactive=true',
          headers: { Authorization: `Bearer ${token}` },
        }).then((res) => {
          expect(res.status).to.eq(200)
          expect(res.body.data.some((r) => r.id === inactiveRoom.id)).to.eq(true)
        })
      })
    })
  })

  it('Consultar quarto por ID numérico, por slug e retornar 404 para inexistente', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      cy.apiRequest({ method: 'GET', url: `/api/rooms/${room.id}` }).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data.slug).to.eq(room.slug)
      })

      cy.apiRequest({ method: 'GET', url: `/api/rooms/${room.slug}` }).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data.id).to.eq(room.id)
      })

      cy.apiRequest({ method: 'GET', url: '/api/rooms/inexistente-999' }).then((res) => {
        expect(res.status).to.eq(404)
        expect(res.body.success).to.eq(false)
      })
    })
  })

  it('Validar filtros inválidos na listagem de quartos', () => {
    cy.apiRequest({
      method: 'GET',
      url: '/api/rooms?minPrice=1000&maxPrice=500',
    }).then((res) => {
      expect(res.status).to.eq(400)
      expect(res.body.success).to.eq(false)
    })

    cy.apiRequest({
      method: 'GET',
      url: `/api/rooms?checkIn=${daysFromToday(10)}&checkOut=${daysFromToday(10)}`,
    }).then((res) => {
      expect(res.status).to.eq(422)
      expect(res.body.success).to.eq(false)
    })

    cy.apiRequest({
      method: 'GET',
      url: `/api/rooms?checkIn=${daysFromToday(-5)}&checkOut=${daysFromToday(-2)}`,
    }).then((res) => {
      expect(res.status).to.eq(422)
      expect(res.body.success).to.eq(false)
    })
  })

  it('Validar contrato de /availability e fronteira [check_in, check_out)', () => {
    const resCheckIn = daysFromToday(20)
    const resCheckOut = daysFromToday(23)

    app.db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: resCheckIn,
            checkOut: resCheckOut,
            nights: 3,
            pricePerNight: 400,
            status: 'confirmed',
          })
          .then(() => {
            cy.apiRequest({
              method: 'GET',
              url: `/api/rooms/${room.id}/availability?checkIn=${resCheckOut}&checkOut=${daysFromToday(25)}&guests=2`,
            }).then((res) => {
              expect(res.status).to.eq(200)
              expect(res.body.data.available).to.eq(true)
              expect(res.body.data.nights).to.eq(2)
              expect(Number(res.body.data.totalAmount)).to.eq(800)
              expect(res.body.data.reasons).to.have.length(0)
              expect(res.body.data.bookedPeriods.length).to.be.greaterThan(0)
            })

            cy.apiRequest({
              method: 'GET',
              url: `/api/rooms/${room.id}/availability?checkIn=${daysFromToday(21)}&checkOut=${daysFromToday(24)}&guests=2`,
            }).then((res) => {
              expect(res.status).to.eq(200)
              expect(res.body.data.available).to.eq(false)
              expect(res.body.data.reasons.length).to.be.greaterThan(0)
            })
          })
      })
    })
  })

  it('Aceitar 2 hóspedes na disponibilidade da Suíte Romântica com Hidromassagem (BUG-02)', () => {
    cy.apiRequest({
      method: 'GET',
      url: `/api/rooms/suite-romantica-hidro/availability?checkIn=${daysFromToday(70)}&checkOut=${daysFromToday(72)}&guests=2`,
    }).then((res) => {
      expect(res.status).to.eq(200)
      expect(res.body.data.available).to.eq(true)
    })
  })

  it('Diferenciar atualização parcial (PATCH) e completa (PUT) de quarto', () => {
    const suffix = uniqueId()

    app.db.createRoom({ name: `Quarto Original ${suffix}`, isActive: true }).then((room) => {
      cy.apiLogin('admin').then((token) => {
        const headers = { Authorization: `Bearer ${token}` }

        cy.apiRequest({
          method: 'PATCH',
          url: `/api/rooms/${room.id}`,
          headers,
          body: { isActive: false },
        }).then((patchRes) => {
          expect(patchRes.status).to.eq(200)
          expect(patchRes.body.data.isActive).to.eq(false)
          expect(patchRes.body.data.name).to.eq(`Quarto Original ${suffix}`)
        })

        cy.apiRequest({
          method: 'PUT',
          url: `/api/rooms/${room.id}`,
          headers,
          body: {
            name: `Quarto Atualizado ${suffix}`,
            category: 'suite',
            shortDescription: 'Descrição curta atualizada via PUT.',
            description: 'Descrição completa atualizada via PUT com mais de vinte caracteres.',
            pricePerNight: 950,
            capacity: 3,
            sizeM2: 50,
            bedType: 'Cama King Size',
            images: [
              'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
            ],
            isActive: true,
            amenityIds: [],
          },
        }).then((putRes) => {
          expect(putRes.status).to.eq(200)
          expect(putRes.body.data.name).to.eq(`Quarto Atualizado ${suffix}`)
          expect(Number(putRes.body.data.pricePerNight)).to.eq(950)
          expect(putRes.body.data.isActive).to.eq(true)
        })
      })
    })
  })

  it('Validar RBAC, conflitos e exclusão 204 em /api/rooms', () => {
    app.db.createRoom({ isActive: true }).then((roomSemReserva) => {
      app.db.createRoom({ isActive: true }).then((roomComReserva) => {
        app.db.createCustomer().then((customer) => {
          app.db
            .createReservation({
              roomId: roomComReserva.id,
              customerId: customer.id,
              checkIn: daysFromToday(30),
              checkOut: daysFromToday(32),
              nights: 2,
              status: 'pending',
            })
            .then(() => {
              cy.apiLogin('receptionist').then((recepToken) => {
                const headers = { Authorization: `Bearer ${recepToken}` }

                cy.apiRequest({
                  method: 'PATCH',
                  url: `/api/rooms/${roomSemReserva.id}`,
                  headers,
                  body: { isActive: false },
                }).then((res) => {
                  expect(res.status).to.eq(403)
                  expect(res.body.error.code).to.eq('FORBIDDEN')
                })

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/rooms/${roomSemReserva.id}`,
                  headers,
                }).then((res) => {
                  expect(res.status).to.eq(403)
                  expect(res.body.error.code).to.eq('FORBIDDEN')
                })
              })

              cy.apiLogin('admin').then((adminToken) => {
                const headers = { Authorization: `Bearer ${adminToken}` }

                cy.apiRequest({
                  method: 'POST',
                  url: '/api/rooms',
                  headers,
                  body: {
                    name: roomSemReserva.name,
                    slug: roomSemReserva.slug,
                    category: 'deluxe',
                    shortDescription: 'Descrição curta para teste de conflito.',
                    description: 'Descrição completa para testar duplicidade de slug/nome.',
                    pricePerNight: 500,
                    capacity: 2,
                    sizeM2: 30,
                    bedType: 'Cama Queen',
                    images: [
                      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
                    ],
                    isActive: true,
                  },
                }).then((res) => {
                  expect(res.status).to.eq(409)
                  expect(res.body.error.code).to.eq('ROOM_SLUG_EXISTS')
                })

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/rooms/${roomComReserva.id}`,
                  headers,
                }).then((res) => {
                  expect(res.status).to.eq(409)
                  expect(res.body.error.code).to.eq('ROOM_HAS_RESERVATIONS')
                })

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/rooms/${roomSemReserva.id}`,
                  headers,
                }).then((res) => {
                  expect(res.status).to.eq(204)
                  expect(res.body).to.eq('')
                })
              })
            })
        })
      })
    })
  })
})
