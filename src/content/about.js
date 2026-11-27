// ABOUT PAGE CONTENT — edit freely. Keep claims about what the system does accurate.
// Sources: README.md, docs/superpowers/specs/, public/data/boundaries/SOURCE.md.
// Do not add statistics, accuracy figures or findings that the project has not produced.

export const about = {
  title: 'About the System',
  lead:
    'A web-based GIS mapping and visualization system that helps the Municipal Agriculture Office of Guindulman view, review and share spatial information about banana plantation areas.',
  overview: [
    'Banana Plantation Mapping is a thesis prototype. It brings plantation areas, official barangay boundaries and satellite imagery together on one interactive map, with a staff portal for uploading and reviewing plantation data.',
    'The system focuses on mapping and visualization. It does not predict disease, yield or harvest.',
  ],
  studyArea: {
    text: 'Guindulman is a coastal municipality in the province of Bohol, Philippines. The system maps banana plantation areas within its official municipal and barangay boundaries.',
    label: 'Calculated from the official boundary data, not official statistics.',
  },
  purpose: [
    'Agricultural planning depends on knowing where crops are grown. One shared map makes plantation information easier to review, discuss and share between the office, partner organisations and the public.',
    'Only data that the Municipal Agriculturist or an administrator has approved appears on the public map.',
  ],
  audiences: [
    { title: 'Public visitors', text: 'Explore the map, view approved plantation areas by barangay and variety, and learn about the system.' },
    {
      title: 'Municipal Agriculturist',
      text: 'Sign in to the portal to upload files or draw fields on the map, review submissions, approve them or reject them with a reason, and view reports.',
    },
    {
      title: 'System Administrator',
      text: 'Everything the Municipal Agriculturist can do, plus creating user accounts, changing roles and access, and choosing whether demonstration data shows on the public map.',
    },
  ],
  method: [
    { title: 'Upload', text: 'Staff upload a GeoJSON, CSV (with a polygon column), zipped Shapefile, KML or KMZ file, or draw fields on the satellite map.' },
    { title: 'Check', text: 'Every feature is checked: it must be a valid polygon, inside Guindulman, inside a real barangay, with a collection date in YYYY-MM-DD. Problems are listed and marked on the map.' },
    { title: 'Review', text: 'The Municipal Agriculturist or an administrator approves the dataset, or rejects it with a reason so it can be fixed and resubmitted.' },
    { title: 'Publish', text: 'Approved data appears on the public map. Pending and rejected data stay private to staff.' },
  ],
  technology: [
    { name: 'React + Vite', role: 'Web interface' },
    { name: 'Leaflet', role: 'Interactive map' },
    { name: 'Turf.js', role: 'Geometry checks and measurements' },
    { name: 'Supabase', role: 'PostgreSQL with PostGIS, sign-in and row-level security' },
    { name: 'Three.js', role: '3D view of Guindulman on the homepage' },
  ],
  imagery: {
    text: 'The satellite background is EOxCloudless 2024, a cloud-free mosaic of Copernicus Sentinel-2 imagery produced by EOX IT Services GmbH. It shows the land cover around the mapped plantation areas.',
    licence: 'Licence: CC BY-NC-SA 4.0, non-commercial use only.',
  },
  results: {
    text: 'Not yet provided. Accuracy figures and findings will be added when field-verified results exist.',
  },
  demoNote:
    'The prototype can show demonstration data. Sample plantation polygons were generated for illustration and do not represent actual plantation locations. They are always labelled, and an administrator can hide them from the public map.',
  sources: [
    'Municipal and barangay boundaries: NAMRIA / PSA via OCHA HDX, dataset cod-ab-phl (CC BY-IGO).',
    'Satellite imagery: EOxCloudless by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2024 (CC BY-NC-SA 4.0).',
    'Map library: Leaflet (BSD-2-Clause).',
  ],
  acknowledgements: [
    'The Municipal Agriculture Office of Guindulman, Bohol, for whom the system is built.',
  ],
}
