# Changelog

## 2.0.0

A new integration; Zaps of 1.x stay on 1.x.

- Sign-in with the EasyWeek account on id.easyweek.app (useruid, OAuth 2 with PKCE, scope `mcp:business`); the token is bound to the workspace chosen on the consent screen.
- Business API v3: local times with offsets, readable error sentences.
- Triggers: New Booking (location and staff filters, full booking with services, staff and totals), Booking Status Changed, New Paid Sale, New Review.
- Actions: Create Booking, Reschedule Booking, Cancel Booking, Change Booking Status, Set Booking Comment, Create Client, Update Client, Block Time for a Staff Member, Reply to Review.
- Searches: Find Client, Find or Create Client, Find Booking, Find Next Free Time Slot.
- Dropdowns of locations, services, staff, statuses, upcoming bookings, clients and reviews.
