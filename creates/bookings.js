'use strict';

const { request, withId, compact } = require('../lib/api');
const fields = require('../lib/fields');

const startsAt = {
  key: 'starts_at',
  label: 'Start Time',
  type: 'datetime',
  required: true,
  helpText:
    'When the visit starts. A time without a time zone is read in the time zone of the location. Use the Find Next Free Time Slot search to get a free time.',
};

const asBooking = (bookingUuid, data) => ({ id: bookingUuid, ...data });

const createBooking = {
  key: 'create_booking',
  noun: 'Booking',
  display: {
    label: 'Create Booking',
    description: 'Books a service for a client, the same way an online booking does.',
  },
  operation: {
    inputFields: [
      fields.location(),
      fields.service,
      fields.staff(),
      startsAt,
      { key: 'customer_first_name', label: 'Client First Name', required: true },
      { key: 'customer_last_name', label: 'Client Last Name' },
      { key: 'customer_phone', label: 'Client Phone', required: true, helpText: 'In international format, for example +491701234567.' },
      { key: 'customer_email', label: 'Client Email' },
      { key: 'booking_comment', label: 'Comment', type: 'text', helpText: 'A note from the client, shown on the booking.' },
      {
        key: 'source',
        label: 'Booking Source',
        helpText: 'Name of a booking source exactly as it is set in your EasyWeek account, for example Instagram.',
      },
    ],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'POST', '/bookings', {
        body: compact({
          location_uuid: input.location_uuid,
          service_uuid: input.service_uuid,
          staffer_uuid: input.staffer_uuid,
          starts_at: input.starts_at,
          customer_first_name: input.customer_first_name,
          customer_last_name: input.customer_last_name,
          customer_phone: input.customer_phone,
          customer_email: input.customer_email,
          booking_comment: input.booking_comment,
          source: input.source,
        }),
      });
      return withId(data);
    },
    sample: fields.bookingSample,
    outputFields: fields.bookingOutputFields,
  },
};

const rescheduleBooking = {
  key: 'reschedule_booking',
  noun: 'Booking',
  display: { label: 'Reschedule Booking', description: 'Moves a booking to another time.' },
  operation: {
    inputFields: [
      fields.booking,
      startsAt,
      {
        key: 'send_notification',
        label: 'Notify the Client',
        type: 'boolean',
        default: 'true',
        helpText: 'Send the client a message about the new time.',
      },
    ],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'PUT', `/bookings/${input.booking_uuid}/reschedule`, {
        body: { starts_at: input.starts_at, send_notification: input.send_notification === true || input.send_notification === 'true' },
      });
      return asBooking(input.booking_uuid, data);
    },
    sample: fields.bookingSample,
  },
};

const cancelBooking = {
  key: 'cancel_booking',
  noun: 'Booking',
  display: { label: 'Cancel Booking', description: 'Cancels a booking.' },
  operation: {
    inputFields: [
      fields.booking,
      { key: 'internal_notes', label: 'Internal Note', helpText: 'Seen by your team only. Up to 255 characters.' },
    ],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'PUT', `/bookings/${input.booking_uuid}/status/cancel`, {
        body: compact({ internal_notes: input.internal_notes }),
      });
      return asBooking(input.booking_uuid, data);
    },
    sample: { ...fields.bookingSample, is_canceled: true },
  },
};

const changeBookingStatus = {
  key: 'change_booking_status',
  noun: 'Booking',
  display: { label: 'Change Booking Status', description: 'Sets one of your own booking statuses, for example Confirmed.' },
  operation: {
    inputFields: [
      fields.booking,
      { key: 'status_uuid', label: 'Status', required: true, dynamic: 'status_list.id.name' },
    ],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'PUT', `/bookings/${input.booking_uuid}/status`, {
        body: { status_uuid: input.status_uuid },
      });
      return asBooking(input.booking_uuid, data);
    },
    sample: fields.bookingSample,
  },
};

const setBookingNote = {
  key: 'set_booking_note',
  noun: 'Booking',
  display: { label: 'Set Booking Comment', description: 'Replaces the comment of a booking.' },
  operation: {
    inputFields: [
      fields.booking,
      { key: 'value', label: 'Comment', type: 'text', required: true, helpText: 'Up to 255 characters.' },
    ],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'POST', `/bookings/${input.booking_uuid}/public_notes`, {
        body: { value: input.value },
      });
      return asBooking(input.booking_uuid, data);
    },
    sample: fields.bookingSample,
  },
};

const blockTime = {
  key: 'block_time',
  noun: 'Blocked Time',
  display: {
    label: 'Block Time for a Staff Member',
    description: 'Closes a period in the schedule of a staff member, so clients cannot book it.',
  },
  operation: {
    inputFields: [
      fields.location(),
      fields.staff(true, 'Whose schedule to block.'),
      { key: 'starts_at', label: 'From', type: 'datetime', required: true },
      { key: 'ends_at', label: 'To', type: 'datetime', required: true },
      { key: 'comment', label: 'Comment', helpText: 'Up to 255 characters.' },
    ],
    perform: async (z, bundle) => {
      const input = bundle.inputData;
      const data = await request(z, 'POST', `/staffers/${input.staffer_uuid}/blocked-spots`, {
        body: compact({
          location_uuid: input.location_uuid,
          starts_at: input.starts_at,
          ends_at: input.ends_at,
          comment: input.comment,
        }),
      });
      return { id: data.id, ...data };
    },
    sample: {
      id: 1024,
      starts_at: '2026-12-10T12:00:00+01:00',
      ends_at: '2026-12-10T13:00:00+01:00',
      timezone: 'Europe/Berlin',
      comment: 'Lunch',
    },
  },
};

module.exports = { createBooking, rescheduleBooking, cancelBooking, changeBookingStatus, setBookingNote, blockTime };
