const crypto = require('crypto')
const { Kysely, PostgresDialect } = require('kysely')
const { Pool } = require('pg')

let kyselyInstance = null

function uniqueId() {
  return crypto.randomUUID().slice(0, 8)
}

function getDb() {
  if (!kyselyInstance) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
      throw new Error('DATABASE_URL não definida no arquivo .env.')
    }

    const pool = new Pool({
      connectionString,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
      max: 5,
    })

    kyselyInstance = new Kysely({
      dialect: new PostgresDialect({ pool }),
    })
  }
  return kyselyInstance
}

async function closeDb() {
  if (kyselyInstance) {
    await kyselyInstance.destroy()
    kyselyInstance = null
  }
}

const dbTasks = {
  async 'db:createRoom'(input = {}) {
    const suffix = uniqueId()

    const row = await getDb()
      .insertInto('rooms')
      .values({
        slug: input.slug ?? `qa-room-${suffix}`,
        name: input.name ?? `Quarto QA ${suffix}`,
        category: input.category ?? 'deluxe',
        short_description: input.shortDescription ?? 'Quarto criado para teste automatizado.',
        description:
          input.description ?? 'Acomodação criada via banco de dados para teste E2E isolado.',
        price_per_night: input.pricePerNight ?? 500,
        capacity: input.capacity ?? 2,
        size_m2: input.sizeM2 ?? 35,
        bed_type: input.bedType ?? 'Cama King Size',
        images: input.images ?? [
          'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
        ],
        is_active: input.isActive ?? true,
      })
      .returning(['id', 'slug', 'name', 'category', 'price_per_night', 'capacity', 'is_active'])
      .executeTakeFirstOrThrow()

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      pricePerNight: Number(row.price_per_night),
      capacity: row.capacity,
      isActive: row.is_active,
    }
  },

  async 'db:deleteRoom'(roomId) {
    await getDb().deleteFrom('rooms').where('id', '=', roomId).execute()
    return null
  },

  async 'db:deleteRoomByName'(name) {
    await getDb().deleteFrom('rooms').where('name', '=', name).execute()
    return null
  },

  async 'db:deactivateAllRooms'() {
    const rows = await getDb()
      .updateTable('rooms')
      .set({ is_active: false })
      .where('is_active', '=', true)
      .returning('id')
      .execute()

    return rows.map((row) => row.id)
  },

  async 'db:activateRooms'(roomIds) {
    if (!roomIds || roomIds.length === 0) return null

    await getDb()
      .updateTable('rooms')
      .set({ is_active: true })
      .where('id', 'in', roomIds)
      .execute()
    return null
  },

  async 'db:createAmenity'(input = {}) {
    const suffix = uniqueId()

    return getDb()
      .insertInto('amenities')
      .values({
        slug: input.slug ?? `qa-amenity-${suffix}`,
        name: input.name ?? `Comodidade QA ${suffix}`,
        description: input.description ?? 'Comodidade criada para teste automatizado.',
        icon: input.icon ?? '✨',
      })
      .returning(['id', 'slug', 'name'])
      .executeTakeFirstOrThrow()
  },

  async 'db:linkRoomAmenity'({ roomId, amenityId }) {
    await getDb()
      .insertInto('room_amenities')
      .values({ room_id: roomId, amenity_id: amenityId })
      .execute()
    return null
  },

  async 'db:deleteAmenity'(amenityId) {
    await getDb().deleteFrom('amenities').where('id', '=', amenityId).execute()
    return null
  },

  async 'db:deleteAmenityByName'(name) {
    await getDb().deleteFrom('amenities').where('name', '=', name).execute()
    return null
  },

  async 'db:createCustomer'(input = {}) {
    const suffix = uniqueId()

    return getDb()
      .insertInto('customers')
      .values({
        name: input.name ?? `Hóspede QA ${suffix}`,
        email: input.email ?? `qa.${suffix}@example.com`,
        phone: input.phone ?? '11999998888',
        document: input.document ?? '52998224725',
      })
      .returning(['id', 'name', 'email'])
      .executeTakeFirstOrThrow()
  },

  async 'db:findCustomerByEmail'(email) {
    const row = await getDb()
      .selectFrom('customers')
      .selectAll()
      .where('email', '=', email)
      .executeTakeFirst()
    return row ?? null
  },

  async 'db:deleteCustomer'(customerId) {
    await getDb().deleteFrom('customers').where('id', '=', customerId).execute()
    return null
  },

  async 'db:deleteCustomerByEmail'(email) {
    await getDb().deleteFrom('customers').where('email', '=', email).execute()
    return null
  },

  async 'db:createReservation'(input) {
    const code = `AUR-${uniqueId().slice(0, 6).toUpperCase()}`
    const nights = input.nights ?? 2
    const pricePerNight = input.pricePerNight ?? 500

    const row = await getDb()
      .insertInto('reservations')
      .values({
        code,
        room_id: input.roomId,
        customer_id: input.customerId,
        check_in: input.checkIn,
        check_out: input.checkOut,
        guests: input.guests ?? 2,
        nights,
        price_per_night: pricePerNight,
        total_amount: pricePerNight * nights,
        status: input.status ?? 'confirmed',
        notes: input.notes ?? null,
      })
      .returning(['id', 'code', 'room_id', 'customer_id', 'status'])
      .executeTakeFirstOrThrow()

    return {
      id: row.id,
      code: row.code,
      roomId: row.room_id,
      customerId: row.customer_id,
      status: row.status,
    }
  },

  async 'db:findReservationByCode'(code) {
    const row = await getDb()
      .selectFrom('reservations')
      .selectAll()
      .where('code', '=', code.toUpperCase())
      .executeTakeFirst()
    return row ?? null
  },

  async 'db:deleteReservation'(reservationId) {
    await getDb().deleteFrom('reservations').where('id', '=', reservationId).execute()
    return null
  },

  async 'db:deleteReservationByCode'(code) {
    await getDb().deleteFrom('reservations').where('code', '=', code.toUpperCase()).execute()
    return null
  },

  async 'db:createPayment'(input) {
    const transactionId = `TXN-QA-${uniqueId().toUpperCase()}`

    return getDb()
      .insertInto('payments')
      .values({
        reservation_id: input.reservationId,
        method: input.method ?? 'credit_card',
        status: input.status ?? 'approved',
        amount: input.amount,
        transaction_id: transactionId,
        card_last4: input.method === 'pix' ? null : '1111',
        card_brand: input.method === 'pix' ? null : 'Visa',
        card_holder: input.method === 'pix' ? null : 'HOSPEDE QA',
        installments: input.installments ?? 1,
        failure_reason: input.failureReason ?? null,
      })
      .returning(['id', 'transaction_id', 'status', 'amount'])
      .executeTakeFirstOrThrow()
  },

  async 'db:findPaymentsByReservationId'(reservationId) {
    return getDb()
      .selectFrom('payments')
      .selectAll()
      .where('reservation_id', '=', reservationId)
      .orderBy('id', 'asc')
      .execute()
  },

  async 'db:createStatusHistory'(input) {
    return getDb()
      .insertInto('reservation_status_history')
      .values({
        reservation_id: input.reservationId,
        from_status: input.fromStatus ?? null,
        to_status: input.toStatus,
        changed_by: input.changedBy ?? 'system',
        reason: input.reason ?? null,
      })
      .returning(['id'])
      .executeTakeFirstOrThrow()
  },

  async 'db:findHistoryByReservationId'(reservationId) {
    return getDb()
      .selectFrom('reservation_status_history')
      .selectAll()
      .where('reservation_id', '=', reservationId)
      .orderBy('id', 'asc')
      .execute()
  },
}

module.exports = {
  dbTasks,
  closeDb,
}
