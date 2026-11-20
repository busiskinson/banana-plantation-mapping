// Authenticated portal operations. The database enforces every permission (RLS + role-checked RPCs);
// these functions only shape requests and surface Supabase's error messages unchanged.
import { getSupabase } from '../lib/supabase.js'
import { NOT_CONFIGURED } from './adapters/supabase-adapter.js'

const STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED']
const round2 = (n) => Math.round(n * 100) / 100

function need(client) {
  if (!client) throw new Error(NOT_CONFIGURED)
  return client
}

async function run(promise) {
  const { data, error } = await promise
  if (error) throw new Error(error.message)
  return data
}

const PAGE_SIZE = 1000 // PostgREST's default row cap

/** Fetches every row of a query in 1000-row pages (the API silently stops at 1000 otherwise). */
export async function fetchAllPages(buildQuery) {
  const rows = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = (await run(buildQuery().range(from, from + PAGE_SIZE - 1))) ?? []
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

/** @returns {Promise<Array<{ id: string, name: string, type: string }>>} */
export function listDataSources(client = getSupabase()) {
  return run(need(client).from('data_sources').select('id, name, type').order('name'))
}

/** Uploads the original file to the private bucket: <user_id>/<tempId>/<safe filename>. */
export async function uploadOriginalFile(file, tempId, client = getSupabase()) {
  const c = need(client)
  const { data: auth } = await c.auth.getUser()
  const safe = file.name.replace(/[^\w.-]+/g, '_')
  const path = `${auth.user.id}/${tempId}/${safe}`
  await run(c.storage.from('uploads').upload(path, file, { upsert: false }))
  return path
}

/** @returns {Promise<string>} new dataset id (status DRAFT) */
export function createDataset({ name, dataSourceId = null, fileFormat = null, originalFilePath = null, features, revisionOf = null }, client = getSupabase()) {
  return run(
    need(client).rpc('create_dataset', {
      p_name: name,
      p_data_source_id: dataSourceId,
      p_file_format: fileFormat,
      p_original_file_path: originalFilePath,
      p_features: features,
      p_revision_of: revisionOf,
    }),
  )
}

/** Creates and submits in ONE database transaction: no orphaned drafts, no duplicates on retry. */
export function createAndSubmitDataset({ name, dataSourceId = null, fileFormat = null, originalFilePath = null, features, revisionOf = null }, client = getSupabase()) {
  return run(
    need(client).rpc('create_and_submit_dataset', {
      p_name: name,
      p_data_source_id: dataSourceId,
      p_file_format: fileFormat,
      p_original_file_path: originalFilePath,
      p_features: features,
      p_revision_of: revisionOf,
    }),
  )
}

export function submitDataset(id, client = getSupabase()) {
  return run(need(client).rpc('submit_dataset', { p_id: id }))
}

/** Either role may decide; a rejection needs a reason (checked here and in the database). */
export async function reviewDataset(id, decision, reason, client = getSupabase()) {
  const trimmed = (reason ?? '').trim()
  if (decision === 'REJECTED' && !trimmed) throw new Error('Rejection needs a reason.')
  return run(need(client).rpc('review_dataset', { p_id: id, p_decision: decision, p_reason: trimmed || null }))
}

/**
 * @param {{ status?: string }} [filter]
 * @returns {Promise<Array<object>>}
 */
export async function listDatasets({ status } = {}, client = getSupabase()) {
  let q = need(client)
    .from('datasets')
    .select(
      'id, name, status, submitted_at, reviewed_at, review_reason, is_published, is_demo, uploaded_by, revision_of, created_at,' +
        ' uploader:profiles!datasets_uploaded_by_fkey(full_name), data_source:data_sources(name),' +
        ' plantation_areas(area_ha), approval_history(self_review, decided_at, decision)',
    )
    .order('created_at', { ascending: false })
  if (status) q = q.eq('status', status)
  const rows = (await run(q)) ?? []
  return rows.map(({ uploader, data_source, plantation_areas, approval_history, ...d }) => ({
    ...d,
    uploaded_by_name: uploader?.full_name ?? null,
    data_source_name: data_source?.name ?? null,
    feature_count: plantation_areas?.length ?? 0,
    total_area_ha: round2((plantation_areas ?? []).reduce((s, p) => s + Number(p.area_ha), 0)),
    self_review: latestDecision(approval_history)?.self_review ?? null,
  }))
}

function latestDecision(history) {
  if (!history?.length) return null
  return [...history].sort((a, b) => String(a.decided_at).localeCompare(String(b.decided_at))).at(-1)
}

/** @returns {Promise<GeoJSON.FeatureCollection>} */
export async function getDatasetFeatures(id, client = getSupabase()) {
  const rows = (await run(need(client).rpc('get_dataset_features', { p_id: id }))) ?? []
  return {
    type: 'FeatureCollection',
    features: rows.map(({ geojson, ...props }) => ({ type: 'Feature', properties: props, geometry: geojson })),
  }
}

export async function listPlantationRecords({ status } = {}, client = getSupabase()) {
  const c = need(client)
  const rows = await fetchAllPages(() => {
    let q = c
      .from('plantation_areas')
      .select('id, plantation_code, area_ha, date_collected, status, is_demo, barangay:barangays(name), dataset:datasets(name, data_source:data_sources(name))')
      .order('plantation_code')
      .order('id')
    if (status) q = q.eq('status', status)
    return q
  })
  return rows.map(({ barangay, dataset, ...r }) => ({
    ...r,
    area_ha: Number(r.area_ha),
    barangay: barangay?.name ?? '',
    dataset_name: dataset?.name ?? '',
    source: dataset?.data_source?.name ?? '',
  }))
}

export async function getPortalStats(client = getSupabase()) {
  const rows = (await run(need(client).from('datasets').select('status, is_demo, plantation_areas(area_ha, barangay_id)'))) ?? []
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]))
  const approvedPlantations = []
  let hasDemo = false
  for (const d of rows) {
    if (d.status in byStatus) byStatus[d.status] += 1
    if (d.status === 'APPROVED') {
      approvedPlantations.push(...(d.plantation_areas ?? []))
      hasDemo ||= !!d.is_demo
    }
  }
  return {
    byStatus,
    approvedAreaHa: round2(approvedPlantations.reduce((s, p) => s + Number(p.area_ha), 0)),
    approvedRecords: approvedPlantations.length,
    barangaysRepresented: new Set(approvedPlantations.map((p) => p.barangay_id)).size,
    hasDemo,
  }
}

// ── Account ──
export async function changePassword(password, client = getSupabase()) {
  const { error } = await need(client).auth.updateUser({ password })
  if (error) throw new Error(error.message)
}

export function clearPasswordChangeFlag(client = getSupabase()) {
  return run(need(client).rpc('clear_password_change_flag'))
}

export async function updateMyName(fullName, client = getSupabase()) {
  const c = need(client)
  const { data: auth } = await c.auth.getUser()
  return run(c.from('profiles').update({ full_name: fullName.trim() }).eq('id', auth.user.id))
}

// ── Settings ──
export async function getSetting(key, client = getSupabase()) {
  const data = await run(need(client).from('app_settings').select('value').eq('key', key).maybeSingle())
  return data?.value ?? null
}

/** Admin only (RLS). Confirms a row was changed so a silent RLS no-op is reported. */
export async function setShowDemoData(show, client = getSupabase()) {
  const rows = await run(need(client).from('app_settings').update({ value: show }).eq('key', 'show_demo_data').select('key'))
  if (!rows?.length) throw new Error('Only an administrator can change this setting.')
}

// ── Reports ──
/**
 * Report figures. Only APPROVED plantations count toward the area-by-barangay totals.
 * Demonstration datasets are left out unless includeDemo is true.
 */
export async function getReportData({ includeDemo = false } = {}, client = getSupabase()) {
  const rows =
    (await run(
      need(client)
        .from('datasets')
        .select(
          'id, name, status, is_demo, submitted_at, reviewed_at, data_source:data_sources(name),' +
            ' plantation_areas(area_ha, barangay:barangays(name))',
        )
        .order('created_at', { ascending: false }),
    )) ?? []
  const kept = includeDemo ? rows : rows.filter((d) => !d.is_demo)
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]))
  const byBarangay = {}
  for (const d of kept) {
    if (d.status in byStatus) byStatus[d.status] += 1
    if (d.status !== 'APPROVED') continue
    for (const p of d.plantation_areas ?? []) {
      const name = p.barangay?.name ?? 'Unknown'
      byBarangay[name] ??= { barangay: name, area_ha: 0, records: 0 }
      byBarangay[name].area_ha += Number(p.area_ha)
      byBarangay[name].records += 1
    }
  }
  return {
    byBarangay: Object.values(byBarangay)
      .map((b) => ({ ...b, area_ha: round2(b.area_ha) }))
      .sort((a, b) => b.area_ha - a.area_ha),
    byStatus,
    datasets: kept.map((d) => ({
      name: d.name,
      status: d.status,
      source: d.data_source?.name ?? '',
      features: d.plantation_areas?.length ?? 0,
      area_ha: round2((d.plantation_areas ?? []).reduce((s, p) => s + Number(p.area_ha), 0)),
      submitted_at: d.submitted_at,
      reviewed_at: d.reviewed_at,
      is_demo: d.is_demo,
    })),
    hasDemo: kept.some((d) => d.is_demo),
  }
}

// ── Activity ──
export function getActivity({ limit = 50, offset = 0, action = null } = {}, client = getSupabase()) {
  return run(need(client).rpc('get_activity', { p_limit: limit, p_offset: offset, p_action: action }))
}

// ── My submissions (fix & resubmit) ──
export function listMySubmissions(client = getSupabase()) {
  return run(need(client).rpc('list_my_submissions'))
}

export function updatePlantation(id, { plantationCode, dateCollected, remarks }, client = getSupabase()) {
  return run(
    need(client).rpc('update_plantation', {
      p_id: id,
      p_plantation_code: plantationCode,
      p_date_collected: dateCollected,
      p_remarks: remarks ?? null,
    }),
  )
}
