'use strict';

const { request, withId, compact } = require('../lib/api');
const fields = require('../lib/fields');

const contactFields = (required) => [
  { key: 'first_name', label: 'First Name', required },
  { key: 'last_name', label: 'Last Name' },
  { key: 'phone', label: 'Phone', required, helpText: 'In international format, for example +491701234567.' },
  { key: 'email', label: 'Email' },
  { key: 'birthday', label: 'Birthday', helpText: 'YYYY-MM-DD, for example 1990-04-21.' },
  { key: 'comment', label: 'Comment', type: 'text' },
];

const body = (input) =>
  compact({
    first_name: input.first_name,
    last_name: input.last_name,
    phone: input.phone,
    email: input.email,
    birthday: input.birthday,
    comment: input.comment,
  });

const createCustomer = {
  key: 'create_customer',
  noun: 'Client',
  display: { label: 'Create Client', description: 'Adds a client to your EasyWeek client base.' },
  operation: {
    inputFields: contactFields(true),
    perform: async (z, bundle) => withId(await request(z, 'POST', '/customers', { body: body(bundle.inputData) })),
    sample: { id: fields.customerSample.uuid, ...fields.customerSample },
    outputFields: fields.customerOutputFields,
  },
};

const updateCustomer = {
  key: 'update_customer',
  noun: 'Client',
  display: { label: 'Update Client', description: 'Changes the details of a client. Empty fields stay as they are.' },
  operation: {
    inputFields: [fields.customer, ...contactFields(false)],
    perform: async (z, bundle) => {
      const update = body(bundle.inputData);
      if (Object.keys(update).length === 0) {
        throw new z.errors.Error('Fill in at least one field to change.', 'NothingToUpdate', 400);
      }
      return withId(await request(z, 'PUT', `/customers/${bundle.inputData.customer_uuid}`, { body: update }));
    },
    sample: { id: fields.customerSample.uuid, ...fields.customerSample },
    outputFields: fields.customerOutputFields,
  },
};

module.exports = { createCustomer, updateCustomer };
