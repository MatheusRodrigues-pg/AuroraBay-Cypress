function getHotelTimezone() {
  return Cypress.env('HOTEL_TIMEZONE') || 'America/Sao_Paulo'
}

function daysFromToday(days) {
  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: getHotelTimezone(),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(target)
}

function uniqueId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8)
  }
  return Math.random().toString(36).slice(2, 10)
}

function apiUrl(endpoint) {
  const configuredApiBase = (Cypress.env('API_BASE_URL') || '').replace(/\/+$/, '')
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`

  if (!configuredApiBase) {
    return normalizedEndpoint.startsWith('/api')
      ? normalizedEndpoint
      : `/api${normalizedEndpoint}`
  }

  const withoutApiPrefix = normalizedEndpoint.replace(/^\/api(?=\/|$)/, '')
  return `${configuredApiBase}${withoutApiPrefix}`
}

module.exports = {
  daysFromToday,
  uniqueId,
  apiUrl,
}
