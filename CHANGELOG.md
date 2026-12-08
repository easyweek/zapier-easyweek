# Changelog

## 2.0.0

- New Booking trigger on the business API v3, with location and staff filters and the full booking (services, staff, totals).
- Booking Status Changed trigger.
- Actions: Create Booking, Reschedule Booking, Cancel Booking, Change Booking Status, Set Booking Comment, Create Client, Update Client, Block Time for a Staff Member.
- Searches: Find Client, Find or Create Client, Find Booking, Find Next Free Time Slot.
- OAuth asks for the `mcp:business` scope next to `servers`; 1.x connections keep their triggers.
- The 1.x triggers New Bookings and New User Bookings stay under their keys, hidden, so migrated Zaps keep running.
- Dropdowns of upcoming bookings and clients for the Booking and Client fields.
