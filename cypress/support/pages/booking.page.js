class BookingPage {
  get checkInInput() {
    return cy.findByLabelText('Check-in *')
  }

  get checkOutInput() {
    return cy.findByLabelText('Check-out *')
  }

  get guestsSelect() {
    return cy.findByLabelText('Hóspedes *')
  }

  get nameInput() {
    return cy.findByLabelText('Nome completo *')
  }

  get emailInput() {
    return cy.findByLabelText('E-mail *')
  }

  get phoneInput() {
    return cy.findByLabelText('Telefone (com DDD) *')
  }

  get documentInput() {
    return cy.findByLabelText('CPF *')
  }

  get notesInput() {
    return cy.findByLabelText('Observações (opcional)')
  }

  get submitButton() {
    return cy.findByRole('button', { name: 'Continuar para pagamento' })
  }

  get summaryTotal() {
    return cy.getByQaId('booking-summary-total')
  }

  get errorAlert() {
    return cy.getByQaId('booking-error')
  }

  goto(roomId, checkIn, checkOut, guests = 2) {
    cy.visit(`/booking?roomId=${roomId}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`)
  }

  submitBooking(data) {
    if (data.checkIn) this.checkInInput.fillField(data.checkIn)
    if (data.checkOut) this.checkOutInput.fillField(data.checkOut)
    if (data.guests) this.guestsSelect.select(String(data.guests))

    this.nameInput.fillField(data.name)
    this.emailInput.fillField(data.email)
    this.phoneInput.fillField(data.phone)
    this.documentInput.fillField(data.document)

    if (data.notes) {
      this.notesInput.fillField(data.notes)
    }

    this.submitButton.click()
  }

  getInputValidationMessage(inputChainable) {
    return inputChainable.invoke('prop', 'validationMessage')
  }
}

module.exports = { BookingPage }
