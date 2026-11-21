# Banana variety on the public map for database data — short design

**Status:** approved · **Size:** small change

## Intent
The public map already colours plantations by variety in mock mode. In **supabase mode** every record
shows grey "Not recorded", even when staff picked a variety while drawing or uploading. Make the
variety show for **real (database) data**. Also give the **demo records in the database** a variety,
so they are coloured too.

## Facts found
- Drawn and uploaded fields already save `variety` in `plantation_areas.attributes`
  (e.g. Cansiwang P-001 → Cavendish).
- `get_public_plantations()` / view `public_plantations` don't return it.
- The demo records in the database (DEMO-U01–U03, DEMO-B01–B04) have no variety, because the demo
  upload files don't include one.
- Mock mode already works, so it isn't touched.

## Goals
1. The public feed returns `variety` = `attributes->>'variety'`. A blank value becomes null. The feed
   still has no `attributes` column, and keeps the same filters and grants.
2. The demo upload files (GeoJSON, CSV, KML, KMZ, zipped Shapefile, batch2) carry a valid `variety` per
   feature, so future demo uploads are coloured.
3. **Existing demo records** in the database get a variety, matched by plantation code from the demo
   files. Only records in datasets with `is_demo = true` whose variety is blank are changed. Real
   records are never modified.
4. The map code doesn't change: `supabase-adapter` passes properties through, and the map already
   colours by `variety`.

## Non-goals
A dedicated `variety` column or check constraint, reports by variety, and editing variety in
My submissions.

## Approaches
- **Picked:** read variety from the existing `attributes` in the public function. It's the smallest
  change, uses the same security, and needs no change to the upload path.
- Alternative: a proper column + constraint. It's bigger (RPC, edit dialog, copying existing values);
  deferred until reports need it.

## Constraints
- Varieties: `Lakatan`, `Saba (Cardaba)`, `Latundan`, `Cavendish`. Any other value is shown as
  "Not recorded" by the map.
- Database changes go in migrations in `supabase/migrations/`, with pgTAP tests in
  `supabase/tests/`. Tests roll back.
- Demo assignment (fixed, my call): U01 Lakatan, U02 Saba (Cardaba), U03 Latundan, B01 Cavendish,
  B02 Lakatan, B03 Saba (Cardaba), B04 Latundan.
