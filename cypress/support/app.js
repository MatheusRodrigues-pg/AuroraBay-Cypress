const { DatabaseHelper } = require('./db')
const { AdminAmenitiesPage } = require('./pages/admin-amenities.page')
const { AdminDashboardPage } = require('./pages/admin-dashboard.page')
const { AdminLoginPage } = require('./pages/admin-login.page')
const { AdminReservationsPage } = require('./pages/admin-reservations.page')
const { AdminRoomsPage } = require('./pages/admin-rooms.page')
const { BookingPage } = require('./pages/booking.page')
const { CatalogPage } = require('./pages/catalog.page')
const { ConfirmationPage } = require('./pages/confirmation.page')
const { HomePage } = require('./pages/home.page')
const { PaymentPage } = require('./pages/payment.page')
const { ReservationSearchPage } = require('./pages/reservation-search.page')
const { RoomDetailsPage } = require('./pages/room-details.page')

const app = {
  db: new DatabaseHelper(),
  home: new HomePage(),
  catalog: new CatalogPage(),
  roomDetails: new RoomDetailsPage(),
  booking: new BookingPage(),
  payment: new PaymentPage(),
  confirmation: new ConfirmationPage(),
  reservationSearch: new ReservationSearchPage(),
  adminLogin: new AdminLoginPage(),
  adminDashboard: new AdminDashboardPage(),
  adminRooms: new AdminRoomsPage(),
  adminAmenities: new AdminAmenitiesPage(),
  adminReservations: new AdminReservationsPage(),
}

module.exports = { app }
