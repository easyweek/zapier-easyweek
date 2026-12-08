'use strict';

// Business API v3 reached with the connection's OAuth token: local times with offsets and readable errors.
const API_PREFIX = '/api/public/v3/mcp';
const PER_PAGE = 100;
// A poll that would need more pages than this stops with an error instead of dropping bookings.
const MAX_PAGES = 20;

const host = () => {
  const value = process.env.EASYWEEK_HOST;
  if (!value) {
    throw new Error('EASYWEEK_HOST is not set for this integration version.');
  }
  return value.replace(/\/+$/, '');
};

const apiUrl = (path) => `${host()}${API_PREFIX}${path}`;

const request = async (z, method, path, options = {}) => {
  const response = await z.request({
    method,
    url: apiUrl(path),
    params: options.params,
    body: options.body,
  });
  return response.data;
};

// Every page of a list endpoint; v3 pages carry meta.has_more.
const fetchAll = async (z, path, params = {}) => {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const data = await request(z, 'GET', path, { params: { ...params, per_page: PER_PAGE, page } });
    if (!Array.isArray(data.data) || !data.meta) {
      throw new Error(`EasyWeek answered ${path} without data and meta.`);
    }
    items.push(...data.data);
    if (!data.meta.has_more) {
      return items;
    }
  }
  throw new z.errors.Error(
    `More than ${MAX_PAGES * PER_PAGE} records match ${path}. Narrow the trigger with a location or staff member.`,
    'TooManyRecords',
    400,
  );
};

// One page for dynamic dropdowns; Zapier counts pages from 0.
const fetchPage = async (z, bundle, path, params = {}) => {
  const page = bundle.meta && bundle.meta.page ? bundle.meta.page + 1 : 1;
  const data = await request(z, 'GET', path, { params: { ...params, per_page: PER_PAGE, page } });
  if (!Array.isArray(data.data)) {
    throw new Error(`EasyWeek answered ${path} without data.`);
  }
  return data.data;
};

// UTC instant in the shape every EasyWeek API version accepts.
const utcInstant = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

const isoDay = (date) => date.toISOString().slice(0, 10);

// '2026-12-10 14:00' becomes '2026-12-10T14:00'; any other shape goes to EasyWeek as typed and is checked there.
const localTime = (value) => String(value).trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/, '$1T$2');

const withId = (record) => ({ id: record.uuid, ...record });

// Inputs Zapier leaves empty arrive as '' or undefined; the API reads an absent key as "not given".
const compact = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && value !== null && value !== ''));

module.exports = { host, apiUrl, request, fetchAll, fetchPage, utcInstant, isoDay, localTime, withId, compact };
