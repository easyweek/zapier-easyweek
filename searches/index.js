'use strict';

const { request, withId, compact } = require('../lib/api');
const fields = require('../lib/fields');

const findCustomer = {
  key: 'find_customer',
  noun: 'Client',
  display: { label: 'Find Client', description: 'Finds a client by phone or email.' },
  operation: {
    inputFields: [
      { key: 'phone', label: 'Phone', helpText: 'In international format, for example +491701234567.' },
      { key: 'email', label: 'Email' },
    ],
    perform: async (z, bundle) => {
      const params = compact({ phone: bundle.inputData.phone, email: bundle.inputData.email });
      if (Object.keys(params).length === 0) {
        throw new z.errors.Error('Fill in a phone or an email to search by.', 'MissingSearch', 400);
      }
      const data = await request(z, 'GET', '/customers', { params: { ...params, per_page: 10 } });
      return data.data.map(withId);
    },
    sample: { id: fields.customerSample.uuid, ...fields.customerSample },
    outputFields: fields.customerOutputFields,
  },
};

const findBooking = {
  key: 'find_booking',
  noun: 'Booking',
  display: { label: 'Find Booking', description: 'Finds a booking by its ID.' },
  operation: {
    inputFields: [fields.booking],
    perform: async (z, bundle) => [withId(await request(z, 'GET', `/bookings/${bundle.inputData.booking_uuid}`))],
    sample: fields.bookingSample,
    outputFields: fields.bookingOutputFields,
  },
};

const findNextTimeSlot = {
  key: 'find_next_time_slot',
  noun: 'Time Slot',
  display: {
    label: 'Find Next Free Time Slot',
    description: 'Finds the earliest time a service can be booked, to pass on to Create Booking.',
  },
  operation: {
    inputFields: [fields.location(), fields.service, fields.staff(false, 'Leave empty to search across every staff member.')],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'GET', `/locations/${input.location_uuid}/time-slots/next`, {
        params: compact({ service_uuid: input.service_uuid, staffer_uuid: input.staffer_uuid }),
      });
      if (!Array.isArray(data.dates)) {
        throw new Error('EasyWeek answered the next time slot without dates.');
      }
      return data.dates
        .filter((day) => day.slot)
        .map((day) => ({
          id: day.slot.starts_at,
          date: day.date,
          timezone: data.timezone,
          currency: data.currency,
          ...day.slot,
        }));
    },
    sample: {
      id: '2026-12-10T14:00:00+01:00',
      date: '2026-12-10',
      timezone: 'Europe/Berlin',
      currency: 'EUR',
      start: '14:00',
      end: '15:00',
      starts_at: '2026-12-10T14:00:00+01:00',
      ends_at: '2026-12-10T15:00:00+01:00',
      price: 4500,
    },
    outputFields: [
      { key: 'starts_at', label: 'Starts At', type: 'datetime' },
      { key: 'ends_at', label: 'Ends At', type: 'datetime' },
      { key: 'date', label: 'Date' },
      { key: 'start', label: 'Start (Local Time)' },
      { key: 'price', label: 'Price (Minor Units)', type: 'integer' },
      { key: 'currency', label: 'Currency' },
    ],
  },
};

module.exports = { findCustomer, findBooking, findNextTimeSlot };
