class PaymentPage {
  get creditCardTab() {
    return cy.getByQaId('payment-method-credit-card')
  }

  get pixTab() {
    return cy.getByQaId('payment-method-pix')
  }

  get cardNumberInput() {
    return cy.findByLabelText('Número do cartão *')
  }

  get cardHolderInput() {
    return cy.findByLabelText('Nome impresso no cartão *')
  }

  get cardExpiryInput() {
    return cy.findByLabelText('Validade (MM/AA) *')
  }

  get cardCvvInput() {
    return cy.findByLabelText('CVV *')
  }

  get installmentsSelect() {
    return cy.findByLabelText('Parcelas')
  }

  get submitButton() {
    return cy.getByQaId('payment-submit')
  }

  get totalAmount() {
    return cy.getByQaId('payment-total-amount')
  }

  get declinedAlert() {
    return cy.getByQaId('payment-declined-alert')
  }

  get pendingAlert() {
    return cy.getByQaId('payment-pending-alert')
  }

  get notPayableAlert() {
    return cy.getByQaId('payment-not-payable')
  }

  get errorAlert() {
    return cy.getByQaId('payment-error')
  }

  goto(reservationCode) {
    cy.visit(`/payment/${reservationCode}`)
  }

  fillCreditCard(card) {
    this.creditCardTab.click()
    this.cardNumberInput.fillField(card.number)
    this.cardHolderInput.fillField(card.holderName)
    this.cardExpiryInput.fillField(card.expiry)
    this.cardCvvInput.fillField(card.cvv)
    if (card.installments) {
      this.installmentsSelect.select(String(card.installments))
    }
  }

  payWithCreditCard(card) {
    this.fillCreditCard(card)
    this.submitButton.click()
  }

  payWithPix(outcome) {
    this.pixTab.click()
    cy.getByQaId('payment-pix-outcome').select(outcome)
    this.submitButton.click()
  }
}

module.exports = { PaymentPage }
