class AdminDashboardPage {
  get userName() {
    return cy.getByQaId('admin-user-name')
  }

  get userRole() {
    return cy.getByQaId('admin-user-role')
  }

  get logoutButton() {
    return cy.getByQaId('admin-logout')
  }

  get kpiConfirmed() {
    return cy.getByQaId('kpi-confirmed')
  }

  get kpiCancelled() {
    return cy.getByQaId('kpi-cancelled')
  }

  get kpiRevenue() {
    return cy.getByQaId('kpi-revenue')
  }

  get upcomingTable() {
    return cy.getByQaId('dashboard-upcoming-table')
  }

  get recentTable() {
    return cy.getByQaId('dashboard-recent-table')
  }

  goto() {
    cy.visit('/admin')
  }

  logout() {
    this.logoutButton.click()
  }

  recentRow(code) {
    return this.recentTable.contains('tr', code)
  }

  getConfirmedCount() {
    return this.kpiConfirmed
      .invoke('text')
      .then((text) => Number(text.match(/Confirmadas\s*(\d+)/i)?.[1] ?? 0))
  }

  getCancelledCount() {
    return this.kpiCancelled
      .invoke('text')
      .then((text) => Number(text.match(/Canceladas\s*(\d+)/i)?.[1] ?? 0))
  }
}

module.exports = { AdminDashboardPage }
