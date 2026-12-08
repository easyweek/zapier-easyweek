'use strict';

const nock = require('nock');
const zapier = require('zapier-platform-core');

process.env.EASYWEEK_HOST = 'https://easyweek.test';
process.env.CLIENT_ID = 'client';
process.env.CLIENT_SECRET = 'secret';

const App = require('../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

const API = 'https://easyweek.test/api/public/v3/mcp';
const authData = { access_token: 'token', refresh_token: 'refresh' };

const booking = (uuid, createdAt, status = 'st-1') => ({
  uuid,
  location_uuid: 'loc-1',
  starts_at: '2026-12-10T14:00:00+01:00',
  status: { uuid: status, name: 'New', type: 'NEW' },
  customer: { uuid: 'cus-1', first_name: 'Anna' },
  created_at: createdAt,
});

afterEach(() => nock.cleanAll());

describe('authentication', () => {
  test('asks for the business API scope next to the 1.x scope', async () => {
    const url = await appTester(App.authentication.oauth2Config.authorizeUrl, {
      inputData: { redirect_uri: 'https://zapier.com/return', state: 'xyz' },
    });
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe('https://easyweek.test/oauth/authorize');
    expect(parsed.searchParams.get('scope')).toBe('servers mcp:business');
    expect(parsed.searchParams.get('client_id')).toBe('client');
  });

  test('tests a connection on the 1.x endpoint', async () => {
    nock('https://easyweek.test').get('/api/ext/services/zapier/me').reply(200, { data: { id: 7, name: 'Anna Owner' } });
    const result = await appTester(App.authentication.test, { authData });
    expect(result.name).toBe('Anna Owner');
  });
});

describe('1.x triggers', () => {
  test('keep their keys and read the 1.x endpoints', async () => {
    nock('https://easyweek.test').get('/api/ext/services/zapier/user/bookings').reply(200, [{ id: 1422, booking_hash_id: '6009746' }]);
    const items = await appTester(App.triggers.new_user_bookings.operation.perform, { authData });
    expect(items[0].id).toBe(1422);
    expect(App.triggers.new_booking.display.hidden).toBe(true);
  });
});

describe('New Booking trigger', () => {
  test('reads every page created in the last day, newest first, with the booking uuid as id', async () => {
    nock(API)
      .get('/bookings')
      .query((q) => q.page === '1' && q.per_page === '100' && /Z$/.test(q.created_at_from) && q.location_uuid === 'loc-1')
      .reply(200, { data: [booking('b-1', '2026-12-08T09:00:00+01:00')], meta: { page: 1, has_more: true } });
    nock(API)
      .get('/bookings')
      .query((q) => q.page === '2')
      .reply(200, { data: [booking('b-2', '2026-12-08T10:00:00+01:00')], meta: { page: 2, has_more: false } });

    const items = await appTester(App.triggers.booking_created.operation.perform, {
      authData,
      inputData: { location_uuid: 'loc-1' },
      meta: {},
    });

    expect(items.map((item) => item.id)).toEqual(['b-2', 'b-1']);
    expect(nock.isDone()).toBe(true);
  });
});

describe('Booking Status Changed trigger', () => {
  test('filters by the chosen status and keys each booking by booking and status', async () => {
    nock(API)
      .get('/bookings')
      .query((q) => q.status_uuid === 'st-9' && /^\d{4}-\d{2}-\d{2}$/.test(q.date_from) && /^\d{4}-\d{2}-\d{2}$/.test(q.date_to))
      .reply(200, { data: [booking('b-1', '2026-12-08T09:00:00+01:00', 'st-9')], meta: { page: 1, has_more: false } });

    const items = await appTester(App.triggers.booking_status_changed.operation.perform, {
      authData,
      inputData: { status_uuid: 'st-9' },
      meta: {},
    });

    expect(items[0].id).toBe('b-1:st-9');
  });
});

describe('errors', () => {
  test('a validation error shows every sentence of the API', async () => {
    nock(API)
      .post('/bookings')
      .reply(422, { message: 'The data is not valid.', errors: { starts_at: ['This time is already taken.'] } });

    await expect(
      appTester(App.creates.create_booking.operation.perform, {
        authData,
        inputData: { location_uuid: 'loc-1', service_uuid: 's-1', starts_at: '2026-12-10T14:00:00+01:00', customer_first_name: 'Anna', customer_phone: '+491701234567' },
      }),
    ).rejects.toThrow('The data is not valid. This time is already taken.');
  });

  test('a 1.x connection without the business scope is asked to reconnect', async () => {
    nock(API).get('/bookings/b-1').reply(403, { message: 'Token does not have MCP scope' });

    await expect(
      appTester(App.searches.find_booking.operation.perform, { authData, inputData: { booking_uuid: 'b-1' } }),
    ).rejects.toThrow('Reconnect your EasyWeek account');
  });
});

describe('Create Booking', () => {
  test('sends only the filled fields', async () => {
    nock(API)
      .post('/bookings', (body) => {
        expect(body).toEqual({
          location_uuid: 'loc-1',
          service_uuid: 's-1',
          starts_at: '2026-12-10T14:00:00+01:00',
          customer_first_name: 'Anna',
          customer_phone: '+491701234567',
        });
        return true;
      })
      .reply(201, booking('b-3', '2026-12-08T11:00:00+01:00'));

    const result = await appTester(App.creates.create_booking.operation.perform, {
      authData,
      inputData: {
        location_uuid: 'loc-1',
        service_uuid: 's-1',
        staffer_uuid: '',
        starts_at: '2026-12-10T14:00:00+01:00',
        customer_first_name: 'Anna',
        customer_phone: '+491701234567',
      },
    });

    expect(result.id).toBe('b-3');
  });
});

describe('Find Next Free Time Slot', () => {
  test('returns the slot with its local start time', async () => {
    nock(API)
      .get('/locations/loc-1/time-slots/next')
      .query({ service_uuid: 's-1' })
      .reply(200, {
        timezone: 'Europe/Berlin',
        currency: 'EUR',
        dates: [{ date: '2026-12-10', slot: { start: '14:00', end: '15:00', starts_at: '2026-12-10T14:00:00+01:00', ends_at: '2026-12-10T15:00:00+01:00', price: 4500 } }],
      });

    const [slot] = await appTester(App.searches.find_next_time_slot.operation.perform, {
      authData,
      inputData: { location_uuid: 'loc-1', service_uuid: 's-1' },
    });

    expect(slot).toMatchObject({ id: '2026-12-10T14:00:00+01:00', starts_at: '2026-12-10T14:00:00+01:00', timezone: 'Europe/Berlin' });
  });
});
