class ConfirmationPage {
  get reservationCode() {
    return cy.getByQaId('booking-confirmation-code')
  }

  get reservationStatus() {
    return cy.getByQaId('confirmation-reservation-status')
  }

  get paymentStatus() {
    return cy.getByQaId('confirmation-payment-status')
  }

  get roomName() {
    return cy.getByQaId('confirmation-room-name')
  }

  get customerName() {
    return cy.getByQaId('confirmation-customer-name')
  }

  get transactionId() {
    return cy.getByQaId('confirmation-transaction-id')
  }

  get payNowButton() {
    return cy.getByQaId('confirmation-pay-now')
  }

  goto(code, options = {}) {
    cy.visit(`/confirmation/${code}`, options)
  }
}

module.exports = { ConfirmationPage }
