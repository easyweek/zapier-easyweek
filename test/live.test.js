'use strict';

// Runs against a real EasyWeek workspace only when EASYWEEK_LIVE_TOKEN (useruid access token with mcp:business, bound to
// a workspace) and EASYWEEK_HOST are set; it creates, moves and cancels a booking there. Use a test workspace.
const zapier = require('zapier-platform-core');

const live = process.env.EASYWEEK_LIVE_TOKEN ? describe : describe.skip;

live('live run against EasyWeek', () => {
  // The live run starts from a ready token and never calls the token endpoint.
  process.env.CLIENT_ID = 'not-used-in-live-run';
  process.env.CLIENT_SECRET = 'not-used-in-live-run';
  process.env.USERUID_AUTHORIZE_URL = 'https://not-used-in-live-run';
  process.env.USERUID_TOKEN_URL = 'https://not-used-in-live-run';
  const App = require('../index');
  const appTester = zapier.createAppTester(App);
  const authData = { access_token: process.env.EASYWEEK_LIVE_TOKEN };
  const run = (operation, inputData = {}, meta = {}) => appTester(operation, { authData, inputData, meta });
  const phone = `+49151${String(Date.now()).slice(-8)}`;
  const state = {};

  jest.setTimeout(60000);

  test('connection test answers the workspace the token is bound to', async () => {
    const workspace = await run(App.authentication.test);
    expect(workspace.name).toBeTruthy();
  });

  test('dropdowns list locations, services, staff and statuses', async () => {
    const [location] = await run(App.triggers.location_list.operation.perform);
    state.location = location.id;
    const [service] = await run(App.triggers.service_list.operation.perform, { location_uuid: state.location });
    state.service = service.id;
    const [staffer] = await run(App.triggers.staff_list.operation.perform, { location_uuid: state.location });
    state.staffer = staffer.id;
    expect(staffer.full_name).toBeTruthy();
    const all = await run(App.triggers.all_status_list.operation.perform);
    state.confirmed = all.find((status) => status.type === 'CONFIRMED').id;
    state.canceled = all.find((status) => status.type === 'CANCELED').id;
    const settable = await run(App.triggers.status_list.operation.perform);
    expect(settable.map((status) => status.id)).toContain(state.confirmed);
  });

  test('finds a free slot and books it', async () => {
    const [slot] = await run(App.searches.find_next_time_slot.operation.perform, {
      location_uuid: state.location,
      service_uuid: state.service,
      staffer_uuid: state.staffer,
    });
    expect(slot.starts_at).toMatch(/[+-]\d{2}:\d{2}$/);
    const booking = await run(App.creates.create_booking.operation.perform, {
      location_uuid: state.location,
      service_uuid: state.service,
      staffer_uuid: state.staffer,
      starts_at: slot.starts_at,
      customer_first_name: 'Zapier',
      customer_last_name: 'Live Check',
      customer_phone: phone,
      customer_email: `zapier-live-${Date.now()}@example.com`,
      booking_comment: 'Created by the Zapier live test',
    });
    state.booking = booking.id;
    expect(booking.starts_at).toBe(slot.starts_at);
    const upcoming = await run(App.triggers.booking_list.operation.perform);
    expect(upcoming.find((item) => item.id === state.booking).label).toContain('Zapier Live Check');
  });

  test('New Booking trigger sees the booking and its details hydrate', async () => {
    const items = await run(App.triggers.booking_created.operation.perform, {}, {});
    const item = items.find((candidate) => candidate.id === state.booking);
    expect(item).toBeDefined();
    const details = await run(App.hydrators.bookingDetails, { uuid: state.booking });
    expect(details.services.length).toBeGreaterThan(0);
    const sample = await run(App.triggers.booking_created.operation.perform, {}, { isLoadingSample: true });
    expect(sample.length).toBeGreaterThan(0);
  });

  test('comment, status, trigger on status, reschedule and cancel', async () => {
    await run(App.creates.set_booking_note.operation.perform, { booking_uuid: state.booking, value: 'Comment from Zapier' });
    const confirmed = await run(App.creates.change_booking_status.operation.perform, {
      booking_uuid: state.booking,
      status_uuid: state.confirmed,
    });
    expect(confirmed.status.uuid).toBe(state.confirmed);

    const changed = await run(App.triggers.booking_status_changed.operation.perform, { status_uuid: state.confirmed });
    expect(changed.map((item) => item.id)).toContain(`${state.booking}:${state.confirmed}`);

    const [next] = await run(App.searches.find_next_time_slot.operation.perform, {
      location_uuid: state.location,
      service_uuid: state.service,
      staffer_uuid: state.staffer,
    });
    const moved = await run(App.creates.reschedule_booking.operation.perform, {
      booking_uuid: state.booking,
      starts_at: next.starts_at,
      send_notification: false,
    });
    expect(moved.starts_at).toBe(next.starts_at);

    const canceled = await run(App.creates.cancel_booking.operation.perform, {
      booking_uuid: state.booking,
      internal_notes: 'Canceled by the Zapier live test',
    });
    expect(canceled.is_canceled).toBe(true);

    const found = await run(App.searches.find_booking.operation.perform, { booking_uuid: state.booking });
    expect(found[0].notes).toBe('Comment from Zapier');
  });

  test('clients: find, update, create', async () => {
    const [client] = await run(App.searches.find_customer.operation.perform, { phone });
    expect(client.first_name).toBe('Zapier');
    const clients = await run(App.triggers.customer_list.operation.perform);
    expect(clients.length).toBeGreaterThan(0);
    expect(clients[0].label).toBeTruthy();
    const updated = await run(App.creates.update_customer.operation.perform, {
      customer_uuid: client.id,
      comment: 'Updated by the Zapier live test',
    });
    expect(updated.comment).toBe('Updated by the Zapier live test');
    const created = await run(App.creates.create_customer.operation.perform, {
      first_name: 'Zapier',
      last_name: 'New Client',
      phone: `+49152${String(Date.now()).slice(-8)}`,
      birthday: '1990-04-21',
    });
    expect(created.id).toBeTruthy();
  });

  test('sales and reviews triggers answer lists', async () => {
    const sales = await run(App.triggers.sale_paid.operation.perform, {}, {});
    expect(Array.isArray(sales)).toBe(true);
    const reviews = await run(App.triggers.review_created.operation.perform);
    expect(Array.isArray(reviews)).toBe(true);
  });

  test('blocks time of a staff member', async () => {
    const day = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const spot = await run(App.creates.block_time.operation.perform, {
      location_uuid: state.location,
      staffer_uuid: state.staffer,
      starts_at: `${day}T12:00:00`,
      ends_at: `${day}T13:00:00`,
      comment: 'Zapier live test',
    });
    expect(spot.starts_at).toMatch(new RegExp(`^${day}T12:00:00[+-]`));
  });
});
