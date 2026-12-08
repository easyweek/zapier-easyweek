'use strict';

const nock = require('nock');
const zapier = require('zapier-platform-core');

process.env.EASYWEEK_HOST = 'https://easyweek.test';
process.env.USERUID_AUTHORIZE_URL = 'https://id.easyweek.test/oauth/authorize';
process.env.USERUID_TOKEN_URL = 'https://useruid.test/p/easyweek/oauth/token';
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
  test('signs in on useruid with PKCE and the business scope', () => {
    const config = App.authentication.oauth2Config;
    expect(config.authorizeUrl.url).toBe('{{process.env.USERUID_AUTHORIZE_URL}}');
    expect(config.authorizeUrl.params.scope).toBe('mcp:business');
    expect(config.enablePkce).toBe(true);
  });

  test('exchanges the code with the client secret and the code verifier', async () => {
    nock('https://useruid.test')
      .post('/p/easyweek/oauth/token', (body) => {
        expect(body).toMatchObject({
          grant_type: 'authorization_code',
          code: 'the-code',
          code_verifier: 'the-verifier',
          client_id: 'client',
          client_secret: 'secret',
          redirect_uri: 'https://zapier.com/return',
        });
        return true;
      })
      .reply(200, { access_token: 'at', refresh_token: 'rt', expires_in: 900 });

    const tokens = await appTester(App.authentication.oauth2Config.getAccessToken, {
      inputData: { code: 'the-code', code_verifier: 'the-verifier', redirect_uri: 'https://zapier.com/return' },
    });
    expect(tokens).toEqual({ access_token: 'at', refresh_token: 'rt' });
  });

  test('keeps the rotated refresh token', async () => {
    nock('https://useruid.test')
      .post('/p/easyweek/oauth/token', (body) => body.grant_type === 'refresh_token' && body.refresh_token === 'refresh')
      .reply(200, { access_token: 'at2', refresh_token: 'rt2', expires_in: 900 });

    const tokens = await appTester(App.authentication.oauth2Config.refreshAccessToken, { authData });
    expect(tokens).toEqual({ access_token: 'at2', refresh_token: 'rt2' });
  });

  test('an ended sign-in asks to reconnect', async () => {
    nock('https://useruid.test')
      .post('/p/easyweek/oauth/token')
      .reply(400, { error: 'invalid_grant', error_description: 'refresh token revoked' });

    await expect(appTester(App.authentication.oauth2Config.refreshAccessToken, { authData })).rejects.toThrow(
      'Reconnect your EasyWeek account',
    );
  });

  test('tests the connection on the workspace the token is bound to', async () => {
    nock(API).get('/workspace').reply(200, { uuid: 'ws-1', name: 'Velora Beauty', slug: 'velora' });
    const result = await appTester(App.authentication.test, { authData });
    expect(result.name).toBe('Velora Beauty');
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

  test('a token without a workspace is asked to reconnect', async () => {
    nock(API).get('/bookings/b-1').reply(403, { message: 'Token is not bound to a workspace' });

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

describe('sales and reviews', () => {
  test('New Paid Sale reads paid sales of the last two days', async () => {
    nock(API)
      .get('/orders')
      .query((q) => q.status === 'paid' && /^\d{4}-\d{2}-\d{2}$/.test(q.date_from) && q.page === '1')
      .reply(200, { data: [{ uuid: 'o-1', status: 'paid' }], meta: { page: 1, has_more: false } });
    const items = await appTester(App.triggers.sale_paid.operation.perform, { authData, inputData: {}, meta: {} });
    expect(items[0].id).toBe('o-1');
  });

  test('New Review keys a review by its booking', async () => {
    nock(API).get('/reviews').query({ stars: '5', per_page: '100' }).reply(200, { data: [{ booking_uuid: 'b-9', stars: 5 }] });
    const items = await appTester(App.triggers.review_created.operation.perform, { authData, inputData: { stars: '5' } });
    expect(items[0].id).toBe('b-9');
  });

  test('Reply to Review sends the reply', async () => {
    nock(API).put('/reviews/b-9/reply', { reply: 'Thank you!' }).reply(200, { booking_uuid: 'b-9', reply: 'Thank you!' });
    const result = await appTester(App.creates.reply_to_review.operation.perform, {
      authData,
      inputData: { booking_uuid: 'b-9', reply: 'Thank you!' },
    });
    expect(result.id).toBe('b-9');
  });
});

describe('times', () => {
  test('a local time goes to EasyWeek without a time zone added', async () => {
    nock(API)
      .put('/bookings/b-1/reschedule', (body) => body.starts_at === '2026-12-10T11:00' && body.send_notification === false)
      .reply(200, { uuid: 'b-1' });
    await appTester(App.creates.reschedule_booking.operation.perform, {
      authData,
      inputData: { booking_uuid: 'b-1', starts_at: '2026-12-10 11:00', send_notification: false },
    });
  });

  test('time inputs are plain strings, not Zapier datetimes', () => {
    const timeFields = [
      ...App.creates.create_booking.operation.inputFields,
      ...App.creates.reschedule_booking.operation.inputFields,
      ...App.creates.block_time.operation.inputFields,
    ].filter((field) => ['starts_at', 'ends_at'].includes(field.key));
    expect(timeFields.length).toBe(4);
    expect(timeFields.every((field) => field.type === undefined)).toBe(true);
  });
});
