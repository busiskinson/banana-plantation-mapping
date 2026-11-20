import { expect, test } from 'vitest'
import {
  createAndSubmitDataset,
  createDataset,
  getDatasetFeatures,
  getPortalStats,
  listDatasets,
  listMySubmissions,
  listPlantationRecords,
  updatePlantation,
  reviewDataset,
  submitDataset,
  uploadOriginalFile,
} from './portal-service.js'
import { fakeSupabase } from '../test/fakeSupabase.js'

const fc = { type: 'FeatureCollection', features: [] }

test('createDataset calls the create_dataset RPC with every parameter', async () => {
  const client = fakeSupabase({ rpc: { create_dataset: { data: 'ds-1' } } })
  const id = await createDataset(
    { name: 'Survey', dataSourceId: 'src-1', fileFormat: 'geojson', originalFilePath: 'u/t/f.geojson', features: fc, revisionOf: null },
    client,
  )
  expect(id).toBe('ds-1')
  expect(client.calls.rpc[0]).toEqual([
    'create_dataset',
    { p_name: 'Survey', p_data_source_id: 'src-1', p_file_format: 'geojson', p_original_file_path: 'u/t/f.geojson', p_features: fc, p_revision_of: null },
  ])
})

test('an RPC error is re-thrown with the database message unchanged', async () => {
  const client = fakeSupabase({ rpc: { create_dataset: { error: { message: 'Feature 2: polygon is outside the Guindulman boundary.' } } } })
  await expect(createDataset({ name: 'x', features: fc }, client)).rejects.toThrow('Feature 2: polygon is outside the Guindulman boundary.')
})

test('rejecting without a reason is refused before calling the database', async () => {
  const client = fakeSupabase()
  await expect(reviewDataset('ds-1', 'REJECTED', '   ', client)).rejects.toThrow('Rejection needs a reason.')
  expect(client.calls.rpc).toHaveLength(0)
})

test('approve and submit call their RPCs', async () => {
  const client = fakeSupabase()
  await submitDataset('ds-1', client)
  await reviewDataset('ds-1', 'APPROVED', '', client)
  expect(client.calls.rpc).toEqual([
    ['submit_dataset', { p_id: 'ds-1' }],
    ['review_dataset', { p_id: 'ds-1', p_decision: 'APPROVED', p_reason: null }],
  ])
})

test('the original file goes to the private bucket under the user folder', async () => {
  const client = fakeSupabase({ userId: 'u-42' })
  const file = new File(['{}'], 'My Survey (v2).geojson', { type: 'application/geo+json' })
  const path = await uploadOriginalFile(file, 'tmp-9', client)
  expect(path).toBe('u-42/tmp-9/My_Survey_v2_.geojson')
  expect(client.calls.upload[0][0]).toBe('uploads')
})

test('listDatasets summarises feature count and total area', async () => {
  const client = fakeSupabase({
    tables: {
      datasets: {
        data: [
          {
            id: 'ds-1', name: 'Survey', status: 'PENDING', uploaded_by: 'u1', is_demo: false,
            uploader: { full_name: 'Ana' }, data_source: { name: 'Field GPS' },
            plantation_areas: [{ area_ha: 1.2 }, { area_ha: 0.3 }],
            approval_history: [],
          },
        ],
      },
    },
  })
  const [d] = await listDatasets({ status: 'PENDING' }, client)
  expect(d).toMatchObject({ id: 'ds-1', uploaded_by_name: 'Ana', data_source_name: 'Field GPS', feature_count: 2, total_area_ha: 1.5 })
  expect(client.calls.from[0].chain).toContainEqual(['eq', 'status', 'PENDING'])
})

test('getDatasetFeatures returns a FeatureCollection from the RPC', async () => {
  const client = fakeSupabase({
    rpc: { get_dataset_features: { data: [{ id: 'p1', plantation_code: 'A', geojson: { type: 'MultiPolygon', coordinates: [] } }] } },
  })
  const out = await getDatasetFeatures('ds-1', client)
  expect(out.features[0]).toMatchObject({ type: 'Feature', properties: { id: 'p1', plantation_code: 'A' }, geometry: { type: 'MultiPolygon' } })
})

test('portal stats count datasets by status and summarise approved plantations', async () => {
  const client = fakeSupabase({
    tables: {
      datasets: {
        data: [
          { status: 'APPROVED', is_demo: true, plantation_areas: [{ area_ha: 1, barangay_id: 'b1' }, { area_ha: 2, barangay_id: 'b2' }] },
          { status: 'PENDING', is_demo: false, plantation_areas: [{ area_ha: 5, barangay_id: 'b3' }] },
          { status: 'REJECTED', is_demo: false, plantation_areas: [] },
        ],
      },
    },
  })
  const s = await getPortalStats(client)
  expect(s).toEqual({
    byStatus: { DRAFT: 0, PENDING: 1, APPROVED: 1, REJECTED: 1, ARCHIVED: 0 },
    approvedAreaHa: 3,
    approvedRecords: 2,
    barangaysRepresented: 2,
    hasDemo: true,
  })
})

test('createAndSubmitDataset uploads and submits in one RPC (one transaction)', async () => {
  const client = fakeSupabase({ rpc: { create_and_submit_dataset: { data: 'ds-2' } } })
  const id = await createAndSubmitDataset({ name: 'Survey', dataSourceId: 'src-1', fileFormat: 'kml', originalFilePath: 'p', features: fc }, client)
  expect(id).toBe('ds-2')
  expect(client.calls.rpc).toEqual([
    ['create_and_submit_dataset', { p_name: 'Survey', p_data_source_id: 'src-1', p_file_format: 'kml', p_original_file_path: 'p', p_features: fc, p_revision_of: null }],
  ])
})

test('listDatasets reads self_review from the most recent decision, whatever order the API returns', async () => {
  const client = fakeSupabase({
    tables: {
      datasets: {
        data: [{
          id: 'ds', name: 'x', status: 'APPROVED', uploader: null, data_source: null, plantation_areas: [],
          approval_history: [
            { self_review: false, decided_at: '2026-11-21T00:00:00Z', decision: 'APPROVED' },
            { self_review: true, decided_at: '2026-11-20T00:00:00Z', decision: 'REJECTED' },
          ],
        }],
      },
    },
  })
  const [d] = await listDatasets({}, client)
  expect(d.self_review).toBe(false)
})

test('plantation records are fetched page by page past the 1000-row API cap', async () => {
  const page = (n, start) => Array.from({ length: n }, (_, i) => ({ id: `r${start + i}`, plantation_code: 'X', area_ha: 1, barangay: null, dataset: null }))
  const client = fakeSupabase({
    tables: {
      plantation_areas: (chain) => {
        const [, from] = chain.find(([m]) => m === 'range')
        return { data: from === 0 ? page(1000, 0) : page(5, 1000) }
      },
    },
  })
  const rows = await listPlantationRecords({}, client)
  expect(rows).toHaveLength(1005)
  expect(client.calls.from.map((c) => c.chain.find(([m]) => m === 'range'))).toEqual([
    ['range', 0, 999],
    ['range', 1000, 1999],
  ])
})

test('submissions, edits and resubmission call their RPCs', async () => {
  const client = fakeSupabase({ rpc: { list_my_submissions: { data: [{ id: 'ds', status: 'REJECTED' }] } } })
  expect(await listMySubmissions(client)).toEqual([{ id: 'ds', status: 'REJECTED' }])
  await updatePlantation('p1', { plantationCode: 'A-1', dateCollected: '2026-03-05', remarks: 'fixed' }, client)
  expect(client.calls.rpc[1]).toEqual(['update_plantation', { p_id: 'p1', p_plantation_code: 'A-1', p_date_collected: '2026-03-05', p_remarks: 'fixed' }])
})
