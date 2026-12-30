const { app } = require('../../support/app')
const { daysFromToday, uniqueId } = require('../../support/helpers')

describe('API — Dashboard Administrativo (/api/admin/dashboard)', () => {
  ;['admin', 'receptionist'].forEach((role) => {
    it(`Permitir consulta ao dashboard para perfil ${role} via Bearer token`, () => {
      cy.apiLogin(role).then((token) => {
        cy.apiRequest({
          method: 'GET',
          url: '/api/admin/dashboard',
          headers: { Authorization: `Bearer ${token}` },
        }).then((res) => {
          expect(res.status).to.eq(200)
          expect(res.body.success).to.eq(true)
          expect(res.body.data).to.include.keys(
            'totalReservations',
            'byStatus',
            'revenue',
            'pendingRevenue',
            'averageTicket',
            'activeRooms',
            'inactiveRooms',
            'occupancyToday',
            'occupancyNext30Days',
            'upcomingCheckIns',
            'recentReservations'
          )
        })
      })
    })
  })

  it('Refletir aprovação e cancelamento de reserva nos indicadores do dashboard via API', () => {
    const email = `dash.${uniqueId()}@example.com`

    app.db.createRoom({ pricePerNight: 500, capacity: 2, isActive: true }).then((room) => {
      cy.apiLogin('admin').then((token) => {
        const headers = { Authorization: `Bearer ${token}` }

        cy.apiRequest({ method: 'GET', url: '/api/admin/dashboard', headers }).then((antesRes) => {
          const confirmadasAntes = Number(antesRes.body.data.byStatus.confirmed)
          const receitaAntes = Number(antesRes.body.data.revenue)

          cy.apiRequest({
            method: 'POST',
            url: '/api/reservations',
            body: {
              roomId: room.id,
              checkIn: daysFromToday(25),
              checkOut: daysFromToday(27),
              guests: 2,
              customer: {
                name: 'Cliente Dashboard QA',
                email,
                phone: '11988887777',
                document: '52998224725',
              },
            },
          }).then((createRes) => {
            expect(createRes.status).to.eq(201)
            const reservation = createRes.body.data
            app.db.trackCleanup(() => app.db.deleteReservation(reservation.id))
            app.db.trackCleanup(() => app.db.deleteCustomerByEmail(email))

            cy.apiRequest({
              method: 'POST',
              url: '/api/payments',
              body: {
                reservationCode: reservation.code,
                method: 'pix',
                simulatedOutcome: 'approved',
              },
            }).then((payRes) => {
              expect(payRes.status).to.eq(201)

              cy.apiRequest({ method: 'GET', url: '/api/admin/dashboard', headers }).then(
                (aposAprovarRes) => {
                  expect(Number(aposAprovarRes.body.data.byStatus.confirmed)).to.be.gte(
                    confirmadasAntes + 1
                  )
                  expect(Number(aposAprovarRes.body.data.revenue)).to.be.gte(receitaAntes + 1000)

                  const canceladasAntes = Number(aposAprovarRes.body.data.byStatus.cancelled)

                  cy.apiRequest({
                    method: 'PATCH',
                    url: `/api/reservations/${reservation.id}`,
                    headers,
                    body: { status: 'cancelled', reason: 'Teste de dashboard via API' },
                  }).then((cancelRes) => {
                    expect(cancelRes.status).to.eq(200)

                    cy.apiRequest({ method: 'GET', url: '/api/admin/dashboard', headers }).then(
                      (aposCancelarRes) => {
                        expect(Number(aposCancelarRes.body.data.byStatus.cancelled)).to.be.gte(
                          canceladasAntes + 1
                        )
                      }
                    )
                  })
                }
              )
            })
          })
        })
      })
    })
  })
})
