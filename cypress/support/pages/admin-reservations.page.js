class AdminReservationsPage {
  get searchInput() {
    return cy.getByQaId('admin-reservations-search')
  }

  get statusFilter() {
    return cy.getByQaId('admin-reservations-status-filter')
  }

  get modalReasonInput() {
    return cy.getByQaId('modal-status-reason')
  }

  get modalHistory() {
    return cy.getByQaId('modal-res-history')
  }

  goto() {
    cy.visit('/admin/reservations')
  }

  reservationRow(code) {
    return cy.getByQaId(`admin-reservation-row-${code}`)
  }

  reservationStatus(code) {
    return cy.getByQaId(`admin-res-status-${code}`)
  }

  openDetails(code) {
    cy.getByQaId(`admin-res-details-${code}`).click()
  }

  changeStatusInModal(status, reason) {
    if (reason) {
      this.modalReasonInput.fillField(reason)
    }
    cy.getByQaId(`modal-status-action-${status}`).click()
  }

  filterBy(status, searchText) {
    this.statusFilter.select(status)
    this.searchInput.fillField(searchText)
  }
}

module.exports = { AdminReservationsPage }
