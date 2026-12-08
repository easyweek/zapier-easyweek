# EasyWeek for Zapier

The [EasyWeek](https://easyweek.io/business) integration on [Zapier](https://zapier.com/apps/easyweek/integrations): start Zaps on new bookings, booking status changes, paid sales and reviews, and create, move and cancel bookings, manage clients, reply to reviews and block staff time from any other app.

EasyWeek is online booking, calendar and client management software for service businesses. Online booking is part of every plan, including the free one.

## What it does

**Triggers**

| Trigger | When it runs |
| --- | --- |
| New Booking | A booking is created: online, by your team or through the API. Optional filters: location, staff member. |
| Booking Status Changed | A booking reaches the status you choose: Confirmed, Completed, Canceled or one of your own. |
| New Paid Sale | A sale at the point of sale is paid: products, services or gift cards. |
| New Review | A client leaves a review after a visit. Optional filters: location, stars. |

**Actions**

| Action | What it does |
| --- | --- |
| Create Booking | Books a service for a client, like an online booking. |
| Reschedule Booking | Moves a booking to another time, with or without a message to the client. |
| Cancel Booking | Cancels a booking. |
| Change Booking Status | Sets one of your booking statuses. |
| Set Booking Comment | Replaces the comment of a booking. |
| Create Client, Update Client | Adds or changes a client in your client base. |
| Block Time for a Staff Member | Closes a period in a staff member's schedule. |
| Reply to Review | Publishes your answer under a client review. |

**Searches**

| Search | What it finds |
| --- | --- |
| Find Client (and Find or Create Client) | A client by phone or email. |
| Find Booking | A booking by its ID. |
| Find Next Free Time Slot | The earliest time a service can be booked, ready for Create Booking. |

Times come with the time zone offset of the location (`2026-12-10T14:00:00+01:00`). A time sent without an offset is read in the time zone of the location. Money is in minor units (cents) next to its currency.

## How it connects

The person signs in with their EasyWeek account on `id.easyweek.app` (OAuth 2 with PKCE, scope `mcp:business`) and picks the workspace Zapier may act in. The access token is bound to that workspace and opens the EasyWeek business API v3 at `/api/public/v3/mcp`, the same API the [EasyWeek MCP server](https://github.com/easyweek/easyweek-mcp) uses. Access tokens live 15 minutes; Zapier refreshes them and keeps the rotated refresh token. The person can revoke the access in the EasyWeek settings.

API reference: [developers.easyweek.io](https://developers.easyweek.io).

## Development

Node.js 22 or newer.

```bash
npm ci
npm test
EASYWEEK_HOST=https://my.easyweek.io USERUID_AUTHORIZE_URL=https://id.easyweek.app/oauth/authorize \
  USERUID_TOKEN_URL=https://api.useruid.com/p/easyweek/oauth/token CLIENT_ID=x CLIENT_SECRET=y \
  npx zapier-platform validate --without-style
```

`test/live.test.js` runs every step against a real account. It creates, moves and cancels a booking there, so point it at a test workspace:

```bash
EASYWEEK_HOST=https://<host> EASYWEEK_LIVE_TOKEN=<useruid access token with mcp:business, bound to the workspace> npx jest test/live.test.js --runInBand
```

The integration version reads `EASYWEEK_HOST`, `USERUID_AUTHORIZE_URL`, `USERUID_TOKEN_URL`, `CLIENT_ID` and `CLIENT_SECRET` from its Zapier environment (`zapier-platform env:set <version> ...`) and fails when one is missing.

## Release

```bash
npx zapier-platform push
npx zapier-platform promote <version>
```

## Support

[Help center](https://support.easyweek.io) or support@easyweek.io.

## License

[MIT](LICENSE)
