'use strict';

const { fetchPage, request, withId } = require('../lib/api');

const hidden = (key, noun, label, perform, canPaginate = true) => ({
  key,
  noun,
  display: { label, description: `Lists ${noun.toLowerCase()} records for dropdowns.`, hidden: true },
  operation: { perform, canPaginate },
});

const requireLocation = (z, bundle) => {
  if (!bundle.inputData.location_uuid) {
    throw new z.errors.Error('Choose a location first.', 'MissingLocation', 400);
  }
  return bundle.inputData.location_uuid;
};

const locationList = hidden('location_list', 'Location', 'Locations', async (z, bundle) =>
  (await fetchPage(z, bundle, '/locations')).map(withId),
);

const serviceList = hidden('service_list', 'Service', 'Services', async (z, bundle) => {
  const location = requireLocation(z, bundle);
  return (await fetchPage(z, bundle, `/locations/${location}/services`)).map(withId);
});

const staffList = hidden('staff_list', 'Staff Member', 'Staff Members', async (z, bundle) => {
  const location = requireLocation(z, bundle);
  return (await fetchPage(z, bundle, `/locations/${location}/staffers`)).map((staffer) => ({
    ...withId(staffer),
    full_name: [staffer.first_name, staffer.last_name].filter(Boolean).join(' '),
  }));
});

const statuses = (path) => async (z) => {
  const data = await request(z, 'GET', path);
  if (!Array.isArray(data.data)) {
    throw new Error(`EasyWeek answered ${path} without data.`);
  }
  return data.data.map(withId);
};

// Statuses a booking can be moved to by hand (the API refuses the default ones).
const statusList = hidden('status_list', 'Booking Status', 'Booking Statuses', statuses('/bookings/statuses'), false);

// Every status of the workspace, canceled and completed included.
const allStatusList = hidden('all_status_list', 'Booking Status', 'All Booking Statuses', statuses('/bookings/statuses/all'), false);

module.exports = { locationList, serviceList, staffList, statusList, allStatusList };
