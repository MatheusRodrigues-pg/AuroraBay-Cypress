class HomePage {
  get heroHeading() {
    return cy.findByRole('heading', {
      name: 'Descanse onde o horizonte encontra o mar.',
    })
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

  get searchButton() {
    return cy.findByRole('button', { name: 'Buscar quartos' })
  }

  get featuredSection() {
    return cy.getByQaId('home-featured-section')
  }

  get featuredRoomCards() {
    return this.featuredSection.find('article')
  }

  goto() {
    cy.visit('/')
  }

  searchRooms(checkIn, checkOut, guests = 2) {
    this.checkInInput.fillField(checkIn)
    this.checkOutInput.fillField(checkOut)
    this.guestsSelect.select(String(guests))
    this.searchButton.click()
  }

  getFieldValidationMessage(field) {
    const input = field === 'checkIn' ? this.checkInInput : this.checkOutInput
    return input.invoke('prop', 'validationMessage')
  }
}

module.exports = { HomePage }
