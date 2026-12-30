const { app } = require('../../support/app')
const { uniqueId } = require('../../support/helpers')

describe('API — Comodidades (/api/amenities)', () => {
  it('Consultar detalhes de comodidade com quartos associados e retornar 404 para inexistente', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createAmenity().then((amenity) => {
        app.db.linkRoomAmenity(room.id, amenity.id).then(() => {
          cy.apiRequest({ method: 'GET', url: `/api/amenities/${amenity.id}` }).then((res) => {
            expect(res.status).to.eq(200)
            expect(res.body.success).to.eq(true)
            expect(res.body.data.id).to.eq(amenity.id)
            expect(res.body.data.rooms.some((r) => r.id === room.id)).to.eq(true)
          })

          cy.apiRequest({ method: 'GET', url: '/api/amenities/999999' }).then((res) => {
            expect(res.status).to.eq(404)
            expect(res.body.success).to.eq(false)
          })
        })
      })
    })
  })

  it('Buscar comodidades ignorando acentos e maiúsculas/minúsculas', () => {
    const suffix = uniqueId()

    app.db.createAmenity({ name: `Café Especial ${suffix}` }).then((amenity) => {
      cy.apiRequest({
        method: 'GET',
        url: `/api/amenities?q=cafe+especial+${suffix}`,
      }).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data.some((a) => a.id === amenity.id)).to.eq(true)
      })
    })
  })

  it('Validar payload inválido, duplicidade case-insensitive e RBAC em /api/amenities', () => {
    const suffix = uniqueId()

    app.db.createAmenity({ name: `Sauna QA ${suffix}` }).then((amenity) => {
      cy.apiLogin('admin').then((adminToken) => {
        const headers = { Authorization: `Bearer ${adminToken}` }

        cy.apiRequest({
          method: 'POST',
          url: '/api/amenities',
          headers,
          body: { name: 'A' },
        }).then((res) => {
          expect(res.status).to.eq(400)
          expect(res.body.error.code).to.eq('VALIDATION_ERROR')
        })

        cy.apiRequest({
          method: 'POST',
          url: '/api/amenities',
          headers,
          body: { name: `sauna qa ${suffix}` },
        }).then((res) => {
          expect(res.status).to.eq(409)
          expect(res.body.error.code).to.eq('AMENITY_ALREADY_EXISTS')
        })
      })

      cy.apiLogin('receptionist').then((recepToken) => {
        const headers = { Authorization: `Bearer ${recepToken}` }

        cy.apiRequest({
          method: 'POST',
          url: '/api/amenities',
          headers,
          body: { name: `Nova Comodidade ${suffix}` },
        }).then((res) => {
          expect(res.status).to.eq(403)
          expect(res.body.error.code).to.eq('FORBIDDEN')
        })

        cy.apiRequest({
          method: 'DELETE',
          url: `/api/amenities/${amenity.id}`,
          headers,
        }).then((res) => {
          expect(res.status).to.eq(403)
          expect(res.body.error.code).to.eq('FORBIDDEN')
        })
      })
    })
  })

  it('Excluir comodidade via API retornando 204 e preservando os quartos associados', () => {
    app.db.createRoom({ isActive: true }).then((room) => {
      app.db.createAmenity().then((amenity) => {
        app.db.linkRoomAmenity(room.id, amenity.id).then(() => {
          cy.apiLogin('admin').then((token) => {
            cy.apiRequest({
              method: 'DELETE',
              url: `/api/amenities/${amenity.id}`,
              headers: { Authorization: `Bearer ${token}` },
            }).then((res) => {
              expect(res.status).to.eq(204)
              expect(res.body).to.eq('')
            })
          })

          cy.apiRequest({ method: 'GET', url: `/api/rooms/${room.id}` }).then((roomRes) => {
            expect(roomRes.status).to.eq(200)
            expect(roomRes.body.data.id).to.eq(room.id)
          })
        })
      })
    })
  })
})
