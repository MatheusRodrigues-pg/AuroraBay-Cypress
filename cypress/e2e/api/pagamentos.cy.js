const { app } = require('../../support/app')
const { daysFromToday } = require('../../support/helpers')

describe('API — Pagamentos Simulados (/api/payments)', () => {
  it('Consultar cartões de teste em /api/payments/test-cards sem autenticação', () => {
    cy.apiRequest({
      method: 'GET',
      url: '/api/payments/test-cards',
    }).then((res) => {
      expect(res.status).to.eq(200)
      expect(res.body.success).to.eq(true)
      expect(res.body.data.cards.length).to.be.greaterThan(0)
    })
  })

  it('Listar pagamentos com filtros/paginação e consultar detalhes por ID', () => {
    app.db.createRoom({ pricePerNight: 500, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn: daysFromToday(15),
            checkOut: daysFromToday(17),
            nights: 2,
            pricePerNight: 500,
            status: 'confirmed',
          })
          .then((reservation) => {
            app.db
              .createPayment({
                reservationId: reservation.id,
                method: 'credit_card',
                status: 'approved',
                amount: 1000,
                installments: 1,
              })
              .then((payment) => {
                cy.apiLogin('receptionist').then((token) => {
                  const headers = { Authorization: `Bearer ${token}` }

                  cy.apiRequest({
                    method: 'GET',
                    url: `/api/payments?status=approved&method=credit_card&reservationCode=${reservation.code}&page=1&pageSize=10`,
                    headers,
                  }).then((listRes) => {
                    expect(listRes.status).to.eq(200)
                    expect(listRes.body.meta).to.include.keys(
                      'page',
                      'pageSize',
                      'total',
                      'totalPages'
                    )
                    expect(listRes.body.data.some((p) => p.id === payment.id)).to.eq(true)
                  })

                  cy.apiRequest({
                    method: 'GET',
                    url: `/api/payments/${payment.id}`,
                    headers,
                  }).then((detailRes) => {
                    expect(detailRes.status).to.eq(200)
                    expect(detailRes.body.data.id).to.eq(payment.id)
                    expect(detailRes.body.data.status).to.eq('approved')
                    expect(Number(detailRes.body.data.amount)).to.eq(1000)
                  })

                  cy.apiRequest({
                    method: 'GET',
                    url: '/api/payments/999999',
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

  it('Validar erros de elegibilidade, concorrência e payload em POST /api/payments', () => {
    const checkIn = daysFromToday(30)
    const checkOut = daysFromToday(32)

    app.db.createRoom({ pricePerNight: 500, isActive: true }).then((room) => {
      app.db.createCustomer().then((customer) => {
        app.db
          .createReservation({
            roomId: room.id,
            customerId: customer.id,
            checkIn,
            checkOut,
            nights: 2,
            pricePerNight: 500,
            status: 'confirmed',
          })
          .then((confirmedRes) => {
            app.db
              .createReservation({
                roomId: room.id,
                customerId: customer.id,
                checkIn,
                checkOut,
                nights: 2,
                pricePerNight: 500,
                status: 'pending',
              })
              .then((disputaRes) => {
                app.db
                  .createReservation({
                    roomId: room.id,
                    customerId: customer.id,
                    checkIn: daysFromToday(35),
                    checkOut: daysFromToday(37),
                    nights: 2,
                    pricePerNight: 500,
                    status: 'cancelled',
                  })
                  .then((cancelledRes) => {
                    app.db
                      .createReservation({
                        roomId: room.id,
                        customerId: customer.id,
                        checkIn: daysFromToday(-3),
                        checkOut: daysFromToday(-1),
                        nights: 2,
                        pricePerNight: 500,
                        status: 'pending',
                      })
                      .then((expiredRes) => {
                        app.db
                          .createReservation({
                            roomId: room.id,
                            customerId: customer.id,
                            checkIn: daysFromToday(40),
                            checkOut: daysFromToday(42),
                            nights: 2,
                            pricePerNight: 500,
                            status: 'pending',
                          })
                          .then((pendingRes) => {
                            const casos = [
                              {
                                body: {
                                  reservationCode: 'AUR-000000',
                                  method: 'pix',
                                  simulatedOutcome: 'approved',
                                },
                                status: 404,
                              },
                              {
                                body: {
                                  reservationCode: confirmedRes.code,
                                  method: 'pix',
                                  simulatedOutcome: 'approved',
                                },
                                status: 409,
                                code: 'RESERVATION_ALREADY_PAID',
                              },
                              {
                                body: {
                                  reservationCode: disputaRes.code,
                                  method: 'pix',
                                  simulatedOutcome: 'approved',
                                },
                                status: 409,
                                code: 'ROOM_UNAVAILABLE',
                              },
                              {
                                body: {
                                  reservationCode: cancelledRes.code,
                                  method: 'pix',
                                  simulatedOutcome: 'approved',
                                },
                                status: 422,
                                code: 'RESERVATION_NOT_PAYABLE',
                              },
                              {
                                body: {
                                  reservationCode: expiredRes.code,
                                  method: 'pix',
                                  simulatedOutcome: 'approved',
                                },
                                status: 422,
                                code: 'RESERVATION_EXPIRED',
                              },
                              {
                                body: {
                                  reservationCode: pendingRes.code,
                                  method: 'credit_card',
                                  card: {
                                    number: '4111111111111111',
                                    holderName: 'TESTE QA',
                                    expiry: '01/20',
                                    cvv: '123',
                                    installments: 1,
                                  },
                                },
                                status: 422,
                                code: 'CARD_EXPIRED',
                              },
                              {
                                body: {
                                  reservationCode: pendingRes.code,
                                  method: 'pix',
                                  simulatedOutcome: 'invalido',
                                },
                                status: 400,
                                code: 'VALIDATION_ERROR',
                              },
                            ]

                            casos.forEach((caso) => {
                              cy.apiRequest({
                                method: 'POST',
                                url: '/api/payments',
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
      })
    })
  })

  ;[
    { parcelas: 1, valorEsperado: 1000, titulo: '1x à vista sem acréscimo' },
    { parcelas: 2, valorEsperado: 1100, titulo: '2x com acréscimo de 10%' },
    { parcelas: 11, valorEsperado: 1100, titulo: '11x com acréscimo de 10% (BUG-01)' },
    { parcelas: 12, valorEsperado: 1100, titulo: '12x com acréscimo de 10%' },
  ].forEach(({ parcelas, valorEsperado, titulo }) => {
    it(`Validar valor processado em POST /api/payments — ${titulo}`, () => {
      app.db.createRoom({ pricePerNight: 500, isActive: true }).then((room) => {
        app.db.createCustomer().then((customer) => {
          app.db
            .createReservation({
              roomId: room.id,
              customerId: customer.id,
              checkIn: daysFromToday(50 + parcelas),
              checkOut: daysFromToday(52 + parcelas),
              nights: 2,
              pricePerNight: 500,
              status: 'pending',
            })
            .then((reservation) => {
              cy.apiRequest({
                method: 'POST',
                url: '/api/payments',
                body: {
                  reservationCode: reservation.code,
                  method: 'credit_card',
                  card: {
                    number: '4111111111111111',
                    holderName: 'CLIENTE QA',
                    expiry: '12/29',
                    cvv: '123',
                    installments: parcelas,
                  },
                },
              }).then((res) => {
                expect(res.status).to.eq(201)
                expect(Number(res.body.data.amount)).to.eq(valorEsperado)
              })
            })
        })
      })
    })
  })
})
