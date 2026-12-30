const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('API — Reservas (/api/reservations)', () => {
  it('Listar reservas com filtros combinados e paginação', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(15),
            checkOut: daysFromToday(17),
            nights: 2,
            status: 'confirmed',
          })
          .then((reservation) => {
            cy.apiLogin('receptionist').then((token) => {
              cy.apiRequest({
                method: 'GET',
                url: `/api/reservations?status=confirmed&roomId=${room.id}&customerId=${customer.id}&page=1&pageSize=10`,
                headers: { Authorization: `Bearer ${token}` },
              }).then((res) => {
                expect(res.status).to.eq(200)
                expect(res.body.success).to.eq(true)
                expect(res.body.meta).to.include.keys('page', 'pageSize', 'total', 'totalPages')
                expect(res.body.data.some((r) => r.code === reservation.code)).to.eq(true)
              })
            })
          })
      })
    })
  })

  it('Consultar detalhes completos e histórico dedicado de uma reserva', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(18),
            checkOut: daysFromToday(20),
            nights: 2,
            status: 'pending',
          })
          .then((reservation) => {
            app.db
              .createStatusHistory({
                reservationId: reservation.id,
                fromStatus: null,
                toStatus: 'pending',
                changedBy: 'system',
                reason: 'Reserva criada',
              })
              .then(() => {
                cy.apiLogin('admin').then((token) => {
                  const headers = { Authorization: `Bearer ${token}` }

                  cy.apiRequest({
                    method: 'GET',
                    url: `/api/reservations/${reservation.id}`,
                    headers,
                  }).then((res) => {
                    expect(res.status).to.eq(200)
                    expect(res.body.data.code).to.eq(reservation.code)
                    expect(res.body.data.customer).to.be.an('object')
                    expect(res.body.data.room).to.be.an('object')
                  })

                  cy.apiRequest({
                    method: 'GET',
                    url: `/api/reservations/${reservation.id}/history`,
                    headers,
                  }).then((histRes) => {
                    expect(histRes.status).to.eq(200)
                    expect(histRes.body.data.length).to.be.greaterThan(0)
                    expect(histRes.body.data[0].toStatus).to.eq('pending')
                  })

                  cy.apiRequest({
                    method: 'GET',
                    url: '/api/reservations/999999/history',
                    headers,
                  }).then((notFoundRes) => {
                    expect(notFoundRes.status).to.eq(404)
                  })
                })
              })
          })
      })
    })
  })

  it('Consultar reserva pública por código de forma case-insensitive e retornar 404 para inexistente', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(22),
            checkOut: daysFromToday(24),
            nights: 2,
            status: 'confirmed',
          })
          .then((reservation) => {
            cy.apiRequest({
              method: 'GET',
              url: `/api/reservations/code/${reservation.code.toLowerCase()}`,
            }).then((res) => {
              expect(res.status).to.eq(200)
              expect(res.body.data.code).to.eq(reservation.code)
            })

            cy.apiRequest({
              method: 'GET',
              url: '/api/reservations/code/AUR-000000',
            }).then((res) => {
              expect(res.status).to.eq(404)
            })
          })
      })
    })
  })

  it('Validar regras de negócio em POST /api/reservations diretamente na API (bypass de UI)', () => {
    app.db.createRoom({ capacity: 2, isActive: true }).then((activeRoom) => {
      app.db.createRoom({ capacity: 2, isActive: false }).then((inactiveRoom) => {
        app.db.createCustomer().then((customer) => {
          app.db
            .createReservation({
              roomId: activeRoom.id,
              customerId: customer.id,
              checkIn: daysFromToday(40),
              checkOut: daysFromToday(43),
              nights: 3,
              status: 'confirmed',
            })
            .then(() => {
              const clienteValido = {
                name: 'Hóspede API QA',
                email: `api.res.${uniqueId()}@example.com`,
                phone: '11988887777',
                document: '52998224725',
              }

              const casos = [
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(10),
                    checkOut: daysFromToday(12),
                    guests: 2,
                    customer: { ...clienteValido, document: '11111111111' },
                  },
                  status: 400,
                  code: 'VALIDATION_ERROR',
                },
                {
                  body: {
                    roomId: 999999,
                    checkIn: daysFromToday(10),
                    checkOut: daysFromToday(12),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 404,
                },
                {
                  body: {
                    roomId: inactiveRoom.id,
                    checkIn: daysFromToday(10),
                    checkOut: daysFromToday(12),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 422,
                  code: 'ROOM_INACTIVE',
                },
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(-2),
                    checkOut: daysFromToday(2),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 422,
                  code: 'CHECKIN_IN_PAST',
                },
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(10),
                    checkOut: daysFromToday(10),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 422,
                  code: 'INVALID_DATE_RANGE',
                },
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(10),
                    checkOut: daysFromToday(41),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 422,
                  code: 'MAX_STAY_EXCEEDED',
                },
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(366),
                    checkOut: daysFromToday(368),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 422,
                  code: 'BOOKING_TOO_FAR_AHEAD',
                },
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(10),
                    checkOut: daysFromToday(12),
                    guests: 3,
                    customer: clienteValido,
                  },
                  status: 422,
                  code: 'CAPACITY_EXCEEDED',
                },
                {
                  body: {
                    roomId: activeRoom.id,
                    checkIn: daysFromToday(41),
                    checkOut: daysFromToday(44),
                    guests: 2,
                    customer: clienteValido,
                  },
                  status: 409,
                  code: 'ROOM_UNAVAILABLE',
                },
              ]

              casos.forEach((caso) => {
                cy.apiRequest({
                  method: 'POST',
                  url: '/api/reservations',
                  body: caso.body,
                }).then((res) => {
                  expect(res.status).to.eq(caso.status)
                  if (caso.code) {
                    expect(res.body.error.code).to.eq(caso.code)
                  }
                })
              })
            })
        })
      })
    })
  })

  it('Criar reserva para 2 hóspedes na Suíte Romântica com Hidromassagem (BUG-02)', () => {
    const email = `bug02.${uniqueId()}@example.com`

    cy.apiRequest({ method: 'GET', url: '/api/rooms/suite-romantica-hidro' }).then((roomRes) => {
      const roomId = roomRes.body.data.id

      cy.apiRequest({
        method: 'POST',
        url: '/api/reservations',
        body: {
          roomId,
          checkIn: daysFromToday(80),
          checkOut: daysFromToday(82),
          guests: 2,
          customer: {
            name: 'Casal QA',
            email,
            phone: '11988887777',
            document: '52998224725',
          },
        },
      }).then((res) => {
        if (res.status === 201 && res.body.data?.id) {
          app.db.trackCleanup(() => app.db.deleteReservation(res.body.data.id))
          app.db.trackCleanup(() => app.db.deleteCustomerByEmail(email))
        }
        expect(res.status).to.eq(201)
      })
    })
  })

  it('Atualizar reserva pendente via PUT e bloquear edição de reservas não pendentes', () => {
    app.db.createRoom({ pricePerNight: 300, capacity: 2, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(50),
            checkOut: daysFromToday(52),
            nights: 2,
            pricePerNight: 300,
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
                pricePerNight: 300,
                status: 'confirmed',
              })
              .then((confirmedRes) => {
                cy.apiLogin('admin').then((token) => {
                  const headers = { Authorization: `Bearer ${token}` }

                  cy.apiRequest({
                    method: 'PUT',
                    url: `/api/reservations/${pendingRes.id}`,
                    headers,
                    body: {
                      roomId: room.id,
                      checkIn: daysFromToday(51),
                      checkOut: daysFromToday(54),
                      guests: 2,
                      notes: 'Atualizada via API',
                    },
                  }).then((res) => {
                    expect(res.status).to.eq(200)
                    expect(res.body.data.nights).to.eq(3)
                    expect(Number(res.body.data.totalAmount)).to.eq(900)
                  })

                  cy.apiRequest({
                    method: 'PUT',
                    url: `/api/reservations/${confirmedRes.id}`,
                    headers,
                    body: {
                      roomId: room.id,
                      checkIn: daysFromToday(61),
                      checkOut: daysFromToday(63),
                      guests: 2,
                    },
                  }).then((res) => {
                    expect(res.status).to.eq(422)
                    expect(res.body.error.code).to.eq('RESERVATION_NOT_EDITABLE')
                  })
                })
              })
          })
      })
    })
  })

  it('Validar transições proibidas via PATCH e exclusão via DELETE por status e RBAC', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(65),
            checkOut: daysFromToday(67),
            nights: 2,
            status: 'pending',
          })
          .then((pendingRes) => {
            app.db
              .createReservation({
                roomId: room.id,
                customerId: customer.id,
                checkIn: daysFromToday(70),
                checkOut: daysFromToday(72),
                nights: 2,
                status: 'confirmed',
              })
              .then((confirmedRes) => {
                app.db
                  .createReservation({
                    roomId: room.id,
                    customerId: customer.id,
                    checkIn: daysFromToday(75),
                    checkOut: daysFromToday(77),
                    nights: 2,
                    status: 'cancelled',
                  })
                  .then((cancelledRes) => {
                    cy.apiLogin('receptionist').then((recepToken) => {
                      cy.apiRequest({
                        method: 'DELETE',
                        url: `/api/reservations/${pendingRes.id}`,
                        headers: { Authorization: `Bearer ${recepToken}` },
                      }).then((res) => {
                        expect(res.status).to.eq(403)
                        expect(res.body.error.code).to.eq('FORBIDDEN')
                      })
                    })

                    cy.apiLogin('admin').then((adminToken) => {
                      const headers = { Authorization: `Bearer ${adminToken}` }

                      cy.apiRequest({
                        method: 'PATCH',
                        url: `/api/reservations/${pendingRes.id}`,
                        headers,
                        body: { status: 'confirmed' },
                      }).then((res) => {
                        expect(res.status).to.eq(422)
                        expect(res.body.error.code).to.eq('PAYMENT_REQUIRED')
                      })

                      cy.apiRequest({
                        method: 'PATCH',
                        url: `/api/reservations/${confirmedRes.id}`,
                        headers,
                        body: { status: 'completed' },
                      }).then((res) => {
                        expect(res.status).to.eq(422)
                        expect(res.body.error.code).to.eq('CHECKIN_NOT_REACHED')
                      })

                      cy.apiRequest({
                        method: 'PATCH',
                        url: `/api/reservations/${cancelledRes.id}`,
                        headers,
                        body: { status: 'confirmed' },
                      }).then((res) => {
                        expect(res.status).to.eq(422)
                        expect(res.body.error.code).to.eq('INVALID_STATUS_TRANSITION')
                      })

                      cy.apiRequest({
                        method: 'DELETE',
                        url: `/api/reservations/${confirmedRes.id}`,
                        headers,
                      }).then((res) => {
                        expect(res.status).to.eq(409)
                        expect(res.body.error.code).to.eq('RESERVATION_NOT_DELETABLE')
                      })

                      cy.apiRequest({
                        method: 'DELETE',
                        url: `/api/reservations/${pendingRes.id}`,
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
})
