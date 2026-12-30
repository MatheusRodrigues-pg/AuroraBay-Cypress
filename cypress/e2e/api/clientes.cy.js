const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('API — Gestão de Clientes (/api/customers)', () => {
  it('Listar clientes com paginação e busca sem acentos', () => {
    const suffix = uniqueId()

    app.db
      .createCustomer({
        name: `João Acento ${suffix}`,
        email: `joao.${suffix}@example.com`,
      })
      .then((customer) => {
        cy.apiLogin('receptionist').then((token) => {
          cy.apiRequest({
            method: 'GET',
            url: `/api/customers?q=joao+acento+${suffix}&page=1&pageSize=10`,
            headers: { Authorization: `Bearer ${token}` },
          }).then((res) => {
            expect(res.status).to.eq(200)
            expect(res.body.success).to.eq(true)
            expect(res.body.meta).to.include.keys('page', 'pageSize', 'total', 'totalPages')
            expect(res.body.data.some((c) => c.id === customer.id)).to.eq(true)
          })
        })
      })
  })

  it('Consultar detalhes de um cliente existente com suas reservas vinculadas', () => {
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
          .then((reservation) => {
            cy.apiLogin('admin').then((token) => {
              cy.apiRequest({
                method: 'GET',
                url: `/api/customers/${customer.id}`,
                headers: { Authorization: `Bearer ${token}` },
              }).then((res) => {
                expect(res.status).to.eq(200)
                expect(res.body.success).to.eq(true)
                expect(res.body.data.id).to.eq(customer.id)
                expect(res.body.data.reservations.some((r) => r.code === reservation.code)).to.eq(
                  true
                )
              })
            })
          })
      })
    })
  })

  it('Retornar 404 ao consultar, atualizar ou excluir cliente inexistente', () => {
    cy.apiLogin('admin').then((token) => {
      const headers = { Authorization: `Bearer ${token}` }

      cy.apiRequest({ method: 'GET', url: '/api/customers/999999', headers }).then((res) => {
        expect(res.status).to.eq(404)
        expect(res.body.success).to.eq(false)
      })

      cy.apiRequest({
        method: 'PUT',
        url: '/api/customers/999999',
        headers,
        body: {
          name: 'Cliente Inexistente',
          email: `inexistente.${uniqueId()}@example.com`,
          phone: '11999998888',
          document: '52998224725',
        },
      }).then((res) => {
        expect(res.status).to.eq(404)
        expect(res.body.success).to.eq(false)
      })

      cy.apiRequest({ method: 'DELETE', url: '/api/customers/999999', headers }).then((res) => {
        expect(res.status).to.eq(404)
        expect(res.body.success).to.eq(false)
      })
    })
  })

  it('Cadastrar e atualizar cliente com sucesso via API', () => {
    const suffix = uniqueId()
    const email = `novo.cliente.${suffix}@example.com`

    cy.apiLogin('receptionist').then((token) => {
      const headers = { Authorization: `Bearer ${token}` }

      cy.apiRequest({
        method: 'POST',
        url: '/api/customers',
        headers,
        body: {
          name: `Cliente Novo ${suffix}`,
          email,
          phone: '11988887777',
          document: '52998224725',
        },
      }).then((createRes) => {
        expect(createRes.status).to.eq(201)
        expect(createRes.body.success).to.eq(true)

        const customerId = createRes.body.data.id
        app.db.trackCleanup(() => app.db.deleteCustomer(customerId))

        cy.apiRequest({
          method: 'PUT',
          url: `/api/customers/${customerId}`,
          headers,
          body: {
            name: `Cliente Atualizado ${suffix}`,
            email,
            phone: '11977776666',
            document: '52998224725',
          },
        }).then((updateRes) => {
          expect(updateRes.status).to.eq(200)
          expect(updateRes.body.data.name).to.eq(`Cliente Atualizado ${suffix}`)
        })
      })
    })
  })

  it('Impedir cadastro de cliente com e-mail duplicado ou dados inválidos', () => {
    app.db.createCustomer().then((existing) => {
      cy.apiLogin('admin').then((token) => {
        const headers = { Authorization: `Bearer ${token}` }

        cy.apiRequest({
          method: 'POST',
          url: '/api/customers',
          headers,
          body: {
            name: 'Duplicado QA',
            email: existing.email,
            phone: '11988887777',
            document: '52998224725',
          },
        }).then((res) => {
          expect(res.status).to.eq(409)
          expect(res.body.error.code).to.eq('EMAIL_ALREADY_EXISTS')
        })

        cy.apiRequest({
          method: 'POST',
          url: '/api/customers',
          headers,
          body: { name: '', email: 'email-invalido', phone: '' },
        }).then((res) => {
          expect(res.status).to.eq(400)
          expect(res.body.error.code).to.eq('VALIDATION_ERROR')
        })
      })
    })
  })

  it('Controlar exclusão de clientes por vínculo de reservas e perfil (admin vs receptionist)', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createCustomer().then((customerSemReserva) => {
        app.db.createCustomer().then((customerComReserva) => {
          app.db
            .createReservation({
              roomId: room.id,
              customerId: customerComReserva.id,
              checkIn: daysFromToday(20),
              checkOut: daysFromToday(22),
              nights: 2,
              status: 'pending',
            })
            .then(() => {
              cy.apiLogin('receptionist').then((recepToken) => {
                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/customers/${customerSemReserva.id}`,
                  headers: { Authorization: `Bearer ${recepToken}` },
                }).then((res) => {
                  expect(res.status).to.eq(403)
                  expect(res.body.error.code).to.eq('FORBIDDEN')
                })
              })

              cy.apiLogin('admin').then((adminToken) => {
                const headers = { Authorization: `Bearer ${adminToken}` }

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/customers/${customerComReserva.id}`,
                  headers,
                }).then((res) => {
                  expect(res.status).to.eq(409)
                  expect(res.body.error.code).to.eq('CUSTOMER_HAS_RESERVATIONS')
                })

                cy.apiRequest({
                  method: 'DELETE',
                  url: `/api/customers/${customerSemReserva.id}`,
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
