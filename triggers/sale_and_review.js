'use strict';

const { fetchAll, request, isoDay, withId, compact } = require('../lib/api');
const fields = require('../lib/fields');

const DAY_MS = 24 * 60 * 60 * 1000;

// Paid sales of the point of sale (orders without a booking); an order opened yesterday and paid today still counts.
const saleCreated = {
  key: 'sale_paid',
  noun: 'Sale',
  display: {
    label: 'New Paid Sale',
    description: 'Triggers when a sale at the point of sale is paid: products, services or gift cards.',
  },
  operation: {
    inputFields: [fields.location(false, 'Only sales of this location. Leave empty for every location.')],
    perform: async (z, bundle) => {
      const filters = compact({ status: 'paid', location_uuid: bundle.inputData.location_uuid });
      if (bundle.meta && bundle.meta.isLoadingSample) {
        const data = await request(z, 'GET', '/orders', { params: { ...filters, per_page: 3 } });
        return data.data.map(withId);
      }
      const orders = await fetchAll(z, '/orders', { ...filters, date_from: isoDay(new Date(Date.now() - DAY_MS)) });
      return orders.map(withId);
    },
    sample: {
      id: '7a1e2c3d-4b5f-4e6a-9b8c-1d2e3f4a5b6c',
      uuid: '7a1e2c3d-4b5f-4e6a-9b8c-1d2e3f4a5b6c',
      order_number: 1042,
      status: 'paid',
      is_reverted: false,
      created_at: '2026-12-08T11:20:00+01:00',
      subtotal: 6500,
      account_paid_amount: 6500,
      payment_method: 'card',
      customer: fields.customerSample,
      goods: [{ good_uuid: '2b3c4d5e-6f70-4a81-9b2c-3d4e5f6a7b8c', name: 'Hair oil', quantity: 1, price: 2000 }],
      services: [],
    },
    outputFields: [
      { key: 'uuid', label: 'Sale ID' },
      { key: 'order_number', label: 'Sale Number', type: 'integer' },
      { key: 'created_at', label: 'Created At', type: 'datetime' },
      { key: 'subtotal', label: 'Subtotal (Minor Units)', type: 'integer' },
      { key: 'account_paid_amount', label: 'Paid (Minor Units)', type: 'integer' },
      { key: 'payment_method', label: 'Payment Method' },
      { key: 'customer__first_name', label: 'Client First Name' },
      { key: 'customer__phone', label: 'Client Phone' },
    ],
  },
};

const reviewSample = {
  id: fields.bookingSample.uuid,
  booking_uuid: fields.bookingSample.uuid,
  location_uuid: fields.bookingSample.location_uuid,
  stars: 5,
  content: 'Lovely visit, thank you!',
  author: 'Anna E.',
  customer_uuid: fields.customerSample.uuid,
  created_at: '2026-12-08T18:05:00+01:00',
  reply: null,
  replied_at: null,
  timezone: 'Europe/Berlin',
};

// One review per booking, so the booking uuid is the review's id.
const reviewCreated = {
  key: 'review_created',
  noun: 'Review',
  display: { label: 'New Review', description: 'Triggers when a client leaves a review after a visit.' },
  operation: {
    inputFields: [
      fields.location(false, 'Only reviews of this location. Leave empty for every location.'),
      {
        key: 'stars',
        label: 'Stars',
        choices: { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' },
        helpText: 'Only reviews with this rating. Leave empty for every rating.',
      },
    ],
    perform: async (z, bundle) => {
      const data = await request(z, 'GET', '/reviews', {
        params: { ...compact({ location_uuid: bundle.inputData.location_uuid, stars: bundle.inputData.stars }), per_page: 100 },
      });
      if (!Array.isArray(data.data)) {
        throw new Error('EasyWeek answered /reviews without data.');
      }
      return data.data.map((review) => ({ id: review.booking_uuid, ...review }));
    },
    sample: reviewSample,
    outputFields: [
      { key: 'booking_uuid', label: 'Booking ID' },
      { key: 'stars', label: 'Stars', type: 'integer' },
      { key: 'content', label: 'Review' },
      { key: 'author', label: 'Author' },
      { key: 'created_at', label: 'Created At', type: 'datetime' },
    ],
  },
};

const replyToReview = {
  key: 'reply_to_review',
  noun: 'Review',
  display: { label: 'Reply to Review', description: 'Publishes your answer under a client review.' },
  operation: {
    inputFields: [
      {
        key: 'booking_uuid',
        label: 'Review',
        required: true,
        dynamic: 'review_created.id.content',
        helpText: 'Pick a review, or map the `booking_uuid` from the New Review trigger.',
      },
      { key: 'reply', label: 'Reply', type: 'text', required: true, helpText: 'Up to 1000 characters.' },
    ],
    perform: async (z, bundle) => {
      const data = await request(z, 'PUT', `/reviews/${bundle.inputData.booking_uuid}/reply`, {
        body: { reply: bundle.inputData.reply },
      });
      return { id: data.booking_uuid, ...data };
    },
    sample: { ...reviewSample, reply: 'Thank you, Anna!', replied_at: '2026-12-08T19:00:00+01:00' },
  },
};

module.exports = { saleCreated, reviewCreated, replyToReview };
