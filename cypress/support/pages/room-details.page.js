class RoomDetailsPage {
  get roomName() {
    return cy.getByQaId('room-detail-name')
  }

  get checkInInput() {
    return cy.findByLabelText('Check-in')
  }

  get checkOutInput() {
    return cy.findByLabelText('Check-out')
  }

  get guestsSelect() {
    return cy.findByLabelText('Hóspedes')
  }

  get availabilityStatus() {
    return cy.getByQaId('availability-status')
  }

  get totalAmount() {
    return cy.getByQaId('detail-total-amount')
  }

  get reserveButton() {
    return cy.findByRole('button', { name: 'Reservar este quarto' })
  }

  goto(slug, options = {}) {
    cy.visit(`/rooms/${slug}`, options)
  }

  checkAvailability(checkIn, checkOut, guests) {
    this.checkInInput.fillField(checkIn)
    this.checkOutInput.fillField(checkOut)
    this.guestsSelect.select(String(guests))
  }
}

module.exports = { RoomDetailsPage }
