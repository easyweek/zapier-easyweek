'use strict';

const { request } = require('./api');

// Full booking (services, staff, order totals) fetched only for records that actually start a Zap.
const bookingDetails = async (z, bundle) => request(z, 'GET', `/bookings/${bundle.inputData.uuid}`);

module.exports = { bookingDetails };
