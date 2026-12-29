class CatalogPage {
  get searchInput() {
    return cy.findByLabelText('Buscar por nome')
  }

  get checkInInput() {
    return cy.findByLabelText('Check-in')
  }

  get checkOutInput() {
    return cy.findByLabelText('Check-out')
  }

  get onlyAvailableCheckbox() {
    return cy.findByLabelText('Somente disponíveis no período')
  }

  get guestsSelect() {
    return cy.findByLabelText('Hóspedes')
  }

  get minPriceInput() {
    return cy.findByLabelText('Preço mín. (R$)')
  }

  get maxPriceInput() {
    return cy.findByLabelText('Preço máx. (R$)')
  }

  get clearFiltersButton() {
    return cy.findByRole('button', { name: /^Limpar$/ })
  }

  get clearEmptyFiltersButton() {
    return cy.findByRole('button', { name: 'Limpar filtros' })
  }

  get emptyState() {
    return cy.getByQaId('catalog-empty')
  }

  get errorAlert() {
    return cy.getByQaId('catalog-error')
  }

  goto() {
    cy.visit('/rooms')
  }

  searchByText(term) {
    this.searchInput.fillField(term)
  }

  filterByPeriod(checkIn, checkOut, onlyAvailable = false) {
    this.checkInInput.fillField(checkIn)
    this.checkOutInput.fillField(checkOut)
    if (onlyAvailable) {
      this.onlyAvailableCheckbox.check()
    }
  }

  filterByGuests(guests) {
    this.guestsSelect.select(String(guests))
  }

  filterByPriceRange(minPrice, maxPrice) {
    this.minPriceInput.fillField(minPrice)
    this.maxPriceInput.fillField(maxPrice)
  }

  amenityCheckbox(amenityName) {
    return cy.findByLabelText(amenityName, { exact: false })
  }

  selectAmenity(amenityName) {
    this.amenityCheckbox(amenityName).check()
  }

  roomHeading(roomName) {
    return cy.contains('h3', roomName)
  }
}

module.exports = { CatalogPage }
