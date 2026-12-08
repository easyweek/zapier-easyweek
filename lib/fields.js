'use strict';

const location = (required = true, helpText = 'The location (branch) of your business.') => ({
  key: 'location_uuid',
  label: 'Location',
  required,
  dynamic: 'location_list.id.name',
  altersDynamicFields: true,
  helpText,
});

const service = {
  key: 'service_uuid',
  label: 'Service',
  required: true,
  dynamic: 'service_list.id.name',
  helpText: 'Services of the chosen location.',
};

const staff = (required = false, helpText = 'Leave empty to let EasyWeek pick any free staff member.') => ({
  key: 'staffer_uuid',
  label: 'Staff Member',
  required,
  dynamic: 'staff_list.id.full_name',
  helpText,
});

const booking = {
  key: 'booking_uuid',
  label: 'Booking',
  required: true,
  dynamic: 'booking_list.id.label',
  helpText: 'Pick an upcoming booking, or map the `uuid` of a booking from the New Booking trigger or the Find Booking search.',
};

const customer = {
  key: 'customer_uuid',
  label: 'Client',
  required: true,
  dynamic: 'customer_list.id.label',
  helpText: 'Pick a client, or map the `uuid` of a client from the Find Client search.',
};

const customerSample = {
  uuid: '3f0c6a8e-5d1b-4b8f-9a51-0c2f7b9d4e11',
  first_name: 'Anna',
  last_name: 'Example',
  middle_name: null,
  phone: '+491701234567',
  email: 'anna@example.com',
};

const bookingSample = {
  id: '9b2d7c41-0e8a-4f3b-8d6e-2a1c5b7e9f30',
  uuid: '9b2d7c41-0e8a-4f3b-8d6e-2a1c5b7e9f30',
  location_uuid: 'c1a7e5d2-4b3f-4a8e-9c6d-7f2e1b0a3d45',
  starts_at: '2026-12-10T14:00:00+01:00',
  ends_at: '2026-12-10T15:00:00+01:00',
  timezone: 'Europe/Berlin',
  duration_minutes: 60,
  status: { uuid: '5e8f1a2b-3c4d-4e5f-8a9b-0c1d2e3f4a5b', name: 'New', type: 'NEW' },
  is_canceled: false,
  is_completed: false,
  customer: customerSample,
  created_at: '2026-12-08T09:15:00+01:00',
};

const bookingOutputFields = [
  { key: 'uuid', label: 'Booking ID' },
  { key: 'location_uuid', label: 'Location ID' },
  { key: 'starts_at', label: 'Starts At', type: 'datetime' },
  { key: 'ends_at', label: 'Ends At', type: 'datetime' },
  { key: 'timezone', label: 'Time Zone' },
  { key: 'duration_minutes', label: 'Duration (Minutes)', type: 'integer' },
  { key: 'status__name', label: 'Status' },
  { key: 'is_canceled', label: 'Canceled', type: 'boolean' },
  { key: 'is_completed', label: 'Completed', type: 'boolean' },
  { key: 'customer__first_name', label: 'Client First Name' },
  { key: 'customer__last_name', label: 'Client Last Name' },
  { key: 'customer__phone', label: 'Client Phone' },
  { key: 'customer__email', label: 'Client Email' },
  { key: 'created_at', label: 'Created At', type: 'datetime' },
];

const customerOutputFields = [
  { key: 'uuid', label: 'Client ID' },
  { key: 'first_name', label: 'First Name' },
  { key: 'last_name', label: 'Last Name' },
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
];

module.exports = {
  location,
  service,
  staff,
  booking,
  customer,
  bookingSample,
  customerSample,
  bookingOutputFields,
  customerOutputFields,
};
