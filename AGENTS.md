# Architecture notes

- Locations (warehouses, branches, customer sites) live in the `stores` table and `store_id` columns: modules ported from Store Ops App keep its names, while the UI says "Location".
- Spare parts are the only item master: `inventory_items` is a view over `spare_parts`, and on-hand quantity changes through `stock_ledger` rows so database triggers keep it correct.
- HR data access is decided in the database by `can_manage_hr()`; `useAuth().isHr` only mirrors it, so screens never become the permission check.
- File buckets are private; saved file links come from `signedUrl()` because public URLs do not work.
- Records relate to customers by `customer_id`; database triggers fill it from `customer_name` and carry renames through, so related lists query by id.
- Ticket deadlines are set by database triggers (`ticket_entitlement`, `add_working_minutes`) so every way of creating a ticket gets them; `src/lib/sla.ts` only mirrors the clock for countdowns.
- Contract coverage of ticket charges is priced in `src/lib/billing.ts` (it has tests) and saved on the invoice through `create_ticket_invoice`, so issued amounts never change with later contract edits.
- Who can take a visit is decided in `src/lib/dispatch.ts` (it has tests), shared by the Dispatch Console and ticket recommendations, so both rank engineers the same way.
- A visit keeps its lead engineer in `appointments.dispatcher_name` and helpers in `appointment_crew`; booking goes through `dispatch_job` so visit, crew and ticket save together.
- Remote fix outcomes are saved through `finish_remote_fix`, and the company's closure and visit rules are enforced by database triggers, so no screen can skip them.
