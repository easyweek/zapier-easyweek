'use strict';

const { fetchAll, request, utcInstant, withId, compact } = require('../lib/api');
const fields = require('../lib/fields');
const hydrators = require('../lib/hydrators');

// Zapier polls every 1 to 15 minutes; a day of overlap is deduplicated by booking id.
const WINDOW_MS = 24 * 60 * 60 * 1000;

const withDetails = (z, booking) => ({
  ...withId(booking),
  details: z.dehydrate(hydrators.bookingDetails, { uuid: booking.uuid }),
});

const perform = async (z, bundle) => {
  const filters = compact({
    location_uuid: bundle.inputData.location_uuid,
    staffer_uuid: bundle.inputData.staffer_uuid,
  });

  // A new account may have no booking from the last day; the sample takes the latest ones instead.
  if (bundle.meta && bundle.meta.isLoadingSample) {
    const data = await request(z, 'GET', '/bookings', { params: { ...filters, per_page: 3 } });
    return data.data.map((booking) => withDetails(z, booking));
  }

  const bookings = await fetchAll(z, '/bookings', {
    ...filters,
    created_at_from: utcInstant(new Date(Date.now() - WINDOW_MS)),
  });

  return bookings
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map((booking) => withDetails(z, booking));
};

module.exports = {
  key: 'booking_created',
  noun: 'Booking',
  display: {
    label: 'New Booking',
    description: 'Triggers when a booking is created in EasyWeek: online, by your team or through the API.',
  },
  operation: {
    inputFields: [
      fields.location(false, 'Only bookings of this location. Leave empty for every location.'),
      fields.staff(false, 'Only bookings of this staff member. Choose a location first.'),
    ],
    perform,
    sample: fields.bookingSample,
    outputFields: fields.bookingOutputFields,
  },
};
