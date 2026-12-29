class AdminRoomsPage {
  get newRoomButton() {
    return cy.getByQaId('admin-room-new')
  }

  get searchInput() {
    return cy.getByQaId('admin-rooms-search')
  }

  get feedbackAlert() {
    return cy.getByQaId('admin-rooms-feedback')
  }

  goto() {
    cy.visit('/admin/rooms')
  }

  roomRow(slug) {
    return cy.getByQaId(`admin-room-row-${slug}`)
  }

  roomStatus(slug) {
    return cy.getByQaId(`admin-room-status-${slug}`)
  }

  toggleButton(slug) {
    return cy.getByQaId(`admin-room-toggle-${slug}`)
  }

  deleteButton(slug) {
    return cy.getByQaId(`admin-room-delete-${slug}`)
  }

  createRoomViaModal(data) {
    this.newRoomButton.click()

    cy.contains('button', 'Salvar quarto')
      .closest('form')
      .within(() => {
        cy.findAllByRole('textbox').eq(0).fillField(data.name)
        if (data.category) {
          cy.findByRole('combobox').select(data.category)
        }
        cy.findAllByRole('spinbutton').eq(0).fillField(data.pricePerNight)
        cy.findAllByRole('spinbutton').eq(1).fillField(data.capacity)
        cy.findAllByRole('spinbutton').eq(2).fillField(data.sizeM2)
        cy.findAllByRole('textbox').eq(1).fillField(data.bedType)
        cy.findAllByRole('textbox').eq(2).fillField(data.shortDescription)
        cy.findAllByRole('textbox').eq(3).fillField(data.description)
        if (data.imageUrl) {
          cy.findAllByRole('textbox').eq(4).fillField(data.imageUrl)
        }
        cy.findByRole('button', { name: 'Salvar quarto' }).click()
      })
  }

  deleteRoomConfirmingDialog(slug) {
    cy.once('window:confirm', () => true)
    this.deleteButton(slug).click()
  }
}

module.exports = { AdminRoomsPage }
