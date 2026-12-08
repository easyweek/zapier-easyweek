'use strict';

const { host } = require('../lib/api');

// The two triggers of version 1.x, kept with their keys so that migrated Zaps keep running; new Zaps use New Booking.
const sample = {
  id: 1422,
  booking_hash_id: '6009746',
  booking_page: 'https://easyweek.io/demo/orders/6009746',
  booking_created_at: '2020-06-17T13:36:37+0000',
  booking_date_start: '2020-06-24T14:00:00+0000',
  booking_date_end: '2020-06-24T16:00:00+0000',
  booking_duration: 120,
  booking_duration_formatted: '2 hours',
  booking_status: 'New',
  booking_price: '4000',
  booking_price_formatted: '40,00 Euro',
  booking_description: 'Some booking comment',
  company_name: 'Ginger',
  company_logo: 'https://cdn.easyweek.io/image/logo.png',
  company_page: 'https://eyw.me/demo',
  location_name: 'Ginger West',
  location_street: '',
  location_apt: '',
  location_zip: '',
  location_city: '',
  location_address_formatted: '',
  location_lat: 23.5122323,
  location_lng: 23.5122323,
  customer_first_name: 'Max',
  customer_last_name: 'Mustermann',
  customer_email: 'max@example.com',
  customer_phone: '+491642321232',
  service_name: 'Ladies - Wash & Wet Haircut',
  service_related: 'Ladies - Fringe Trim; Ladies - Brazilian Blow Dry',
  user_name: 'Chris',
  user_email: 'chris@example.com',
  user_phone: '+495122312322'
};

// Field definitions as they were in 1.1.0, so the version check sees no change.
const newBookingFields = [
  { key: 'id', label: 'System ID', type: 'integer' },
  { key: 'booking_hash_id', label: 'Booking ID', type: 'string' },
  { key: 'booking_page', label: 'Confirmation Page' },
  { key: 'booking_created_at', label: 'Created At' },
  { key: 'booking_date_start', label: 'Start Date' },
  { key: 'booking_date_end', label: 'End Date' },
  { key: 'booking_duration', label: 'Duration (min)', type: 'integer' },
  { key: 'booking_duration_formatted', label: 'Duration (formatted)' },
  { key: 'booking_status', label: 'Booking Status' },
  { key: 'booking_price', label: 'Price (in cent)' },
  { key: 'booking_price_formatted', label: 'Price (formatted)' },
  { key: 'company_name', label: 'Company Name' },
  { key: 'company_logo', label: 'Company Logo' },
  { key: 'company_page', label: 'Company Page' },
  { key: 'location_name', label: 'Location Name' },
  { key: 'location_street', label: 'Location Street' },
  { key: 'location_apt', label: 'Location Apt' },
  { key: 'location_zip', label: 'Location Postcode' },
  { key: 'location_city', label: 'Location City' },
  { key: 'location_address_formatted', label: 'Location Address (formatted)' },
  { key: 'location_lat', label: 'Location Latitude', type: 'number' },
  { key: 'location_lng', label: 'Location Longitude', type: 'number' },
  { key: 'customer_first_name', label: 'Customer First Name' },
  { key: 'customer_last_name', label: 'Customer Last Name' },
  { key: 'customer_email', label: 'Customer E-Mail' },
  { key: 'customer_phone', label: 'Customer Phone' },
  { key: 'service_name', label: 'Main Service Name' },
  { key: 'service_related', label: 'Related Services Name' },
  { key: 'user_name', label: 'User Name' },
  { key: 'user_email', label: 'User E-Mail' },
  { key: 'user_phone', label: 'User Phone' },
  { key: 'booking_description', label: 'Comment', type: 'string' }
];

const newUserBookingsFields = [
  { key: 'id', label: 'System ID', type: 'integer' },
  { key: 'booking_hash_id', label: 'Booking ID', type: 'string' },
  { key: 'booking_page', label: 'Confirmation Page', type: 'string' },
  { key: 'booking_created_at', label: 'Created At', type: 'string' },
  { key: 'booking_date_start', label: 'Start Date', type: 'string' },
  { key: 'booking_date_end', label: 'End Date', type: 'string' },
  { key: 'booking_duration', label: 'Duration (min)', type: 'integer' },
  { key: 'booking_duration_formatted', label: 'Duration (formatted)', type: 'string' },
  { key: 'booking_status', label: 'Booking Status', type: 'string' },
  { key: 'booking_price', label: 'Price (in cent)', type: 'string' },
  { key: 'booking_price_formatted', label: 'Price (formatted)', type: 'string' },
  { key: 'company_name', label: 'Company Name', type: 'string' },
  { key: 'company_logo', label: 'Company Logo', type: 'string' },
  { key: 'company_page', label: 'Company Page', type: 'string' },
  { key: 'location_name', label: 'Location Name', type: 'string' },
  { key: 'location_street', label: 'Location Street', type: 'string' },
  { key: 'location_apt', label: 'Location Apt', type: 'string' },
  { key: 'location_zip', label: 'Location Postcode', type: 'string' },
  { key: 'location_city', label: 'Location City', type: 'string' },
  { key: 'location_address_formatted', label: 'Location Address (formatted)', type: 'string' },
  { key: 'location_lat', label: 'Location Latitude', type: 'number' },
  { key: 'location_lng', label: 'Location Longitude', type: 'number' },
  { key: 'customer_first_name', label: 'Customer First Name', type: 'string' },
  { key: 'customer_last_name', label: 'Customer Last Name', type: 'string' },
  { key: 'customer_email', label: 'Customer E-Mail', type: 'string' },
  { key: 'customer_phone', label: 'Customer Phone', type: 'string' },
  { key: 'service_name', label: 'Main Service Name', type: 'string' },
  { key: 'service_related', label: 'Related Services Name', type: 'string' },
  { key: 'user_name', label: 'User Name', type: 'string' },
  { key: 'user_email', label: 'User E-Mail', type: 'string' },
  { key: 'user_phone', label: 'User Phone', type: 'string' },
  { key: 'booking_description', label: 'Comment', type: 'string' }
];

const legacy = (key, label, description, path, outputFields) => ({
  key,
  noun: 'Booking',
  display: { label, description, hidden: true },
  operation: {
    type: 'polling',
    perform: async (z) => {
      const response = await z.request({ url: `${host()}/api/ext/services/zapier/${path}` });
      if (!Array.isArray(response.data)) {
        throw new Error('EasyWeek answered the 1.x booking list without a list.');
      }
      return response.data;
    },
    sample,
    outputFields,
  },
});

module.exports = {
  newBooking: legacy('new_booking', 'New Bookings (1.x)', 'Triggers when a new appointment is booked.', 'bookings', newBookingFields),
  newUserBookings: legacy(
    'new_user_bookings',
    'New User Bookings (1.x)',
    'Triggers when a new user booking is created.',
    'user/bookings',
    newUserBookingsFields,
  ),
};
