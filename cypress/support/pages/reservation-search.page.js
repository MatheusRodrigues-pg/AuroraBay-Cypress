class ReservationSearchPage {
  get codeInput() {
    return cy.findByLabelText('Código da reserva')
  }

  get submitButton() {
    return cy.findByRole('button', { name: 'Consultar' })
  }

  get resultSection() {
    return cy.getByQaId('reservation-search-result')
  }

  get errorAlert() {
    return cy.getByQaId('reservation-search-error')
  }

  goto() {
    cy.visit('/reservations/search')
  }

  searchByCode(code) {
    this.codeInput.fillField(code)
    this.submitButton.click()
  }
}

module.exports = { ReservationSearchPage }
