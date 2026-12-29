class DatabaseHelper {
  constructor() {
    this.cleanupStack = []
  }

  trackCleanup(fn) {
    this.cleanupStack.push(fn)
  }

  cleanup() {
    const actions = this.cleanupStack.splice(0).reverse()
    actions.forEach((action) => {
      action()
    })
  }

  createRoom(input = {}, { autoCleanup = true } = {}) {
    return cy.task('db:createRoom', input, { log: false }).then((room) => {
      if (autoCleanup) {
        this.trackCleanup(() => this.deleteRoom(room.id))
      }
      return room
    })
  }

  deleteRoom(roomId) {
    return cy.task('db:deleteRoom', roomId, { log: false })
  }

  deleteRoomByName(name) {
    return cy.task('db:deleteRoomByName', name, { log: false })
  }

  deactivateAllRooms({ autoCleanup = true } = {}) {
    return cy.task('db:deactivateAllRooms', null, { log: false }).then((roomIds) => {
      if (autoCleanup && roomIds.length > 0) {
        this.trackCleanup(() => this.activateRooms(roomIds))
      }
      return roomIds
    })
  }

  activateRooms(roomIds) {
    return cy.task('db:activateRooms', roomIds, { log: false })
  }

  createAmenity(input = {}, { autoCleanup = true } = {}) {
    return cy.task('db:createAmenity', input, { log: false }).then((amenity) => {
      if (autoCleanup) {
        this.trackCleanup(() => this.deleteAmenity(amenity.id))
      }
      return amenity
    })
  }

  linkRoomAmenity(roomId, amenityId) {
    return cy.task('db:linkRoomAmenity', { roomId, amenityId }, { log: false })
  }

  deleteAmenity(amenityId) {
    return cy.task('db:deleteAmenity', amenityId, { log: false })
  }

  deleteAmenityByName(name) {
    return cy.task('db:deleteAmenityByName', name, { log: false })
  }

  createCustomer(input = {}, { autoCleanup = true } = {}) {
    return cy.task('db:createCustomer', input, { log: false }).then((customer) => {
      if (autoCleanup) {
        this.trackCleanup(() => this.deleteCustomer(customer.id))
      }
      return customer
    })
  }

  findCustomerByEmail(email) {
    return cy.task('db:findCustomerByEmail', email, { log: false })
  }

  deleteCustomer(customerId) {
    return cy.task('db:deleteCustomer', customerId, { log: false })
  }

  deleteCustomerByEmail(email) {
    return cy.task('db:deleteCustomerByEmail', email, { log: false })
  }

  createReservation(input, { autoCleanup = true } = {}) {
    return cy.task('db:createReservation', input, { log: false }).then((reservation) => {
      if (autoCleanup) {
        this.trackCleanup(() => this.deleteReservation(reservation.id))
      }
      return reservation
    })
  }

  findReservationByCode(code) {
    return cy.task('db:findReservationByCode', code, { log: false })
  }

  deleteReservation(reservationId) {
    return cy.task('db:deleteReservation', reservationId, { log: false })
  }

  deleteReservationByCode(code) {
    return cy.task('db:deleteReservationByCode', code, { log: false })
  }

  createPayment(input) {
    return cy.task('db:createPayment', input, { log: false })
  }

  findPaymentsByReservationId(reservationId) {
    return cy.task('db:findPaymentsByReservationId', reservationId, { log: false })
  }

  createStatusHistory(input) {
    return cy.task('db:createStatusHistory', input, { log: false })
  }

  findHistoryByReservationId(reservationId) {
    return cy.task('db:findHistoryByReservationId', reservationId, { log: false })
  }
}

module.exports = { DatabaseHelper }
