class AdminAmenitiesPage {
  get newAmenityButton() {
    return cy.getByQaId('admin-amenity-new')
  }

  get nameInput() {
    return cy.getByQaId('amenity-form-name')
  }

  get iconInput() {
    return cy.getByQaId('amenity-form-icon')
  }

  get descriptionInput() {
    return cy.getByQaId('amenity-form-description')
  }

  get submitButton() {
    return cy.getByQaId('amenity-form-submit')
  }

  goto() {
    cy.visit('/admin/amenities')
  }

  amenityRow(slug) {
    return cy.getByQaId(`admin-amenity-row-${slug}`)
  }

  deleteButton(slug) {
    return cy.getByQaId(`admin-amenity-delete-${slug}`)
  }

  createAmenity(name, roomSlugs = []) {
    this.newAmenityButton.click()
    this.nameInput.fillField(name)
    roomSlugs.forEach((slug) => {
      cy.getByQaId(`amenity-form-room-${slug}`).check()
    })
    this.submitButton.click()
  }

  deleteAmenityConfirmingDialog(slug) {
    cy.once('window:confirm', () => true)
    this.deleteButton(slug).click()
  }
}

module.exports = { AdminAmenitiesPage }
