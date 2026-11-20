// ABOUT PAGE CONTENT — edit freely. Keep claims about what the system does accurate.

export const about = {
  title: 'About the System',
  lead:
    'A web-based mapping and visualization system that helps the Municipal Agriculture Office of Guindulman view, review and share spatial information about banana plantation areas.',
  purpose: [
    'Agricultural planning depends on knowing where crops are grown. This system brings plantation areas, barangay boundaries and satellite imagery together on one interactive map so that the information is easier to review, discuss and share.',
    'The system focuses on mapping and visualization. It does not predict disease, yield or harvest.',
  ],
  audiences: [
    { title: 'Public visitors', text: 'Explore approved map layers and read about the research.' },
    {
      title: 'Municipal Agriculturist',
      text: 'Upload plantation data, review submissions, approve or reject them, and view reports. (Planned portal.)',
    },
    { title: 'System Administrator', text: 'Manage user accounts, datasets and map layers. (Planned portal.)' },
  ],
  workflow: [
    { title: 'Upload', text: 'An authorized user uploads plantation data (GeoJSON, CSV with coordinates, zipped Shapefile, or KML/KMZ).' },
    { title: 'Validate', text: 'The system checks file type, required fields and polygon geometry, and shows a preview.' },
    { title: 'Review', text: 'The Municipal Agriculturist or an administrator approves or rejects the dataset. A rejection needs a reason.' },
    { title: 'Publish', text: 'Only approved data appears as verified data on the public map. Pending and rejected data stay private.' },
  ],
  demoNote:
    'This prototype currently shows demonstration data. The sample plantation polygons were generated for illustration and do not represent actual plantation locations. When verified data from the Municipal Agriculture Office is available, it can be imported through the portal and replace the demonstration data without rebuilding the system.',
  sources: [
    'Municipal and barangay boundaries: NAMRIA / PSA via OCHA HDX (CC BY-IGO).',
    'Satellite imagery: EOxCloudless by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2024 (CC BY-NC-SA 4.0, non-commercial use).',
  ],
}
