// ─────────────────────────────────────────────────────────────────────────────
// RESEARCH PAGE CONTENT — edit this file only (no JSX needed).
// Replace each "[To be supplied by the researcher]" with your approved thesis text.
// Each string in `body` becomes one paragraph. `list` items become bullet points.
// Do NOT add findings, accuracy figures or statistics that are not in your approved paper.
// ─────────────────────────────────────────────────────────────────────────────

export const PLACEHOLDER = '[To be supplied by the researcher]'

/** Official barangays (NAMRIA / PSA via OCHA HDX, extracted 2026-11-20). */
export const BARANGAYS = [
  'Basdio', 'Bato', 'Bayong', 'Biabas', 'Bulawan', 'Cabantian', 'Canhaway', 'Cansiwang',
  'Casbu', 'Catungawan Norte', 'Catungawan Sur', 'Guinacot', 'Guio-ang', 'Lombog', 'Mayuga',
  'Sawang (Pob.)', 'Tabajan (Pob.)', 'Tabunok', 'Trinidad',
]

export const research = {
  title: 'Research Information',
  intro:
    'GIS-based mapping and visualization of banana plantation areas in the Municipality of Guindulman, Bohol, Philippines.',
  sections: [
    { id: 'rationale', title: 'Introduction and Rationale', body: [PLACEHOLDER] },
    { id: 'objectives', title: 'Research Objectives', body: [PLACEHOLDER] },
    { id: 'scope', title: 'Scope and Limitations', body: [PLACEHOLDER] },
    {
      id: 'study-area',
      title: 'Study Area',
      body: [
        'The study area is the Municipality of Guindulman, a coastal municipality in the province of Bohol, Philippines.',
        `Official boundary data from NAMRIA and the Philippine Statistics Authority (distributed through OCHA HDX, CC BY-IGO) lists ${BARANGAYS.length} barangays:`,
      ],
      list: BARANGAYS,
    },
    { id: 'significance', title: 'Significance of the Study', body: [PLACEHOLDER] },
  ],
  accuracy: {
    title: 'Accuracy assessment',
    empty: 'Accuracy assessment data has not yet been provided.',
  },
}
