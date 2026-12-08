'use strict';

const { version } = require('./package.json');
const { version: platformVersion } = require('zapier-platform-core');

const authentication = require('./authentication');
const { addBearer, handleErrors } = require('./lib/middleware');
const hydrators = require('./lib/hydrators');
const dropdowns = require('./triggers/dropdowns');
const bookingCreated = require('./triggers/booking_created');
const bookingStatusChanged = require('./triggers/booking_status_changed');
const { saleCreated, reviewCreated, replyToReview } = require('./triggers/sale_and_review');
const bookings = require('./creates/bookings');
const customers = require('./creates/customers');
const searches = require('./searches');

const byKey = (items) => Object.fromEntries(items.map((item) => [item.key, item]));

module.exports = {
  version,
  platformVersion,
  authentication,
  // Inputs reach perform as typed; lib/api.js compact() drops the empty ones on purpose.
  flags: { cleanInputData: false },
  beforeRequest: [addBearer],
  afterResponse: [handleErrors],
  hydrators,
  triggers: byKey([bookingCreated, bookingStatusChanged, saleCreated, reviewCreated, ...Object.values(dropdowns)]),
  creates: byKey([...Object.values(bookings), ...Object.values(customers), replyToReview]),
  searches: byKey(Object.values(searches)),
  searchOrCreates: {
    find_customer: {
      key: 'find_customer',
      display: {
        label: 'Find or Create Client',
        description: 'Finds a client by phone or email and creates one when there is none.',
      },
      search: 'find_customer',
      create: 'create_customer',
    },
  },
};
