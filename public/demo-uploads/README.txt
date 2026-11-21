DEMO upload files — NOT actual plantation data.
Use these to demonstrate the upload workflow in the portal. Choose the "Demonstration data"
source when uploading so they stay flagged as demo data.

demo-plantations.geojson / .csv / .kml / .kmz / -shp.zip  — 3 valid sample polygons, same content
demo-invalid.geojson — 1 valid, 1 outside Guindulman, 1 missing date (shows error messages)
demo-plantations-batch2.geojson — 4 more valid sample polygons (Basdio, Bulawan, Trinidad, Canhaway)
geojson-io-template.geojson — starting file for drawing plantations in geojson.io (see README)

Regenerate: node scripts/generate-demo-uploads.mjs
