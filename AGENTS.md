# Architecture notes

- Locations (warehouses, branches, customer sites) live in the `stores` table and `store_id` columns: modules ported from Store Ops App keep its names, while the UI says "Location".
- Spare parts are the only item master: `inventory_items` is a view over `spare_parts`, and on-hand quantity changes through `stock_ledger` rows so database triggers keep it correct.
- HR data access is decided in the database by `can_manage_hr()`; `useAuth().isHr` only mirrors it, so screens never become the permission check.
- File buckets are private; saved file links come from `signedUrl()` because public URLs do not work.
- Records relate to customers by `customer_id`; database triggers fill it from `customer_name` and carry renames through, so related lists query by id.
