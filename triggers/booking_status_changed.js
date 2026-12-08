'use strict';

const { fetchAll, request, isoDay, withId, compact } = require('../lib/api');
const fields = require('../lib/fields');
const hydrators = require('../lib/hydrators');

const DAY_MS = 24 * 60 * 60 * 1000;
// Visits from a week ago (late completion, no-show) up to a year ahead (cancellations of future visits).
const PAST_DAYS = 7;
const FUTURE_DAYS = 365;

const perform = async (z, bundle) => {
  const now = Date.now();
  const params = compact({
    status_uuid: bundle.inputData.status_uuid,
    location_uuid: bundle.inputData.location_uuid,
  });

  if (bundle.meta && bundle.meta.isLoadingSample) {
    const data = await request(z, 'GET', '/bookings', { params: { ...params, per_page: 3 } });
    return data.data.map((booking) => toItem(z, booking));
  }

  const bookings = await fetchAll(z, '/bookings', {
    ...params,
    date_from: isoDay(new Date(now - PAST_DAYS * DAY_MS)),
    date_to: isoDay(new Date(now + FUTURE_DAYS * DAY_MS)),
  });

  return bookings.map((booking) => toItem(z, booking));
};

// One booking fires once per status it reaches, so the id joins both.
const toItem = (z, booking) => ({
  ...withId(booking),
  id: `${booking.uuid}:${booking.status.uuid}`,
  details: z.dehydrate(hydrators.bookingDetails, { uuid: booking.uuid }),
});

module.exports = {
  key: 'booking_status_changed',
  noun: 'Booking',
  display: {
    label: 'Booking Status Changed',
    description: 'Triggers when a booking gets the status you choose, for example canceled, completed or confirmed.',
  },
  operation: {
    inputFields: [
      {
        key: 'status_uuid',
        label: 'Status',
        required: true,
        dynamic: 'all_status_list.id.name',
        helpText: 'The Zap runs when a booking reaches this status.',
      },
      fields.location(false, 'Only bookings of this location. Leave empty for every location.'),
    ],
    perform,
    sample: { ...fields.bookingSample, id: `${fields.bookingSample.uuid}:${fields.bookingSample.status.uuid}` },
    outputFields: fields.bookingOutputFields,
  },
};
