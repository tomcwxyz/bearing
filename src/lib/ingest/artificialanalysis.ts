// Artificial Analysis v2 ingest, with Performance v3 and versioned evidence.
// https://artificialanalysis.ai/data-api/docs
// API keys are server-side only; Free and Pro response shapes are supported.

import { ingestSnapshot } from '../benchmarks'
import { autoMatchUnmatched } from './auto-match'
import { noopLog, type IngestOptions, type IngestResult } from './types'
import { buildAaSnapshotRows, validateAaCoverage, type AaModel } from './artificialanalysis-evidence'

// V2 replaces /data/llms/models on 4 November 2026. Pro includes granular
// evaluations; Free supplies headline indices and performance.
const AA_PRO_URL = 'https://artificialanalysis.ai/api/v2/language/models'
const AA_FREE_URL = 'https://artificialanalysis.ai/api/v2/language/models/free'

interface AaResponse {
  tier?: string
  intelligence_index_version?: number
  data: AaModel[]
  pagination?: {
    has_more: boolean
    page: number
    total_pages: number
  }
}

async function fetchModels(log: (m: string) => void): Promise<{ models: AaModel[]; intelligenceVersion: number; tier: string }> {
  const apiKey = process.env.AA_API_KEY ?? process.env.ARTIFICIAL_ANALYSIS_API_KEY
  if (!apiKey) throw new Error('AA_API_KEY or ARTIFICIAL_ANALYSIS_API_KEY not set')

  // Pro and commercial keys receive the granular category scores. Free keys
  // are supported, but return only AA's headline indices.
  let endpoint = AA_PRO_URL
  const models: AaModel[] = []
  let page = 1
  let intelligenceVersion: number | undefined
  let tier = 'unknown'

  while (true) {
    let body: AaResponse | null = null
    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await fetch(`${endpoint}?page=${page}`, {
        headers: { 'x-api-key': apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(25000),
      })
      if (res.status === 403 && endpoint === AA_PRO_URL) {
        log('  AA key has Free access: using headline indices')
        endpoint = AA_FREE_URL
        models.length = 0
        page = 1
        intelligenceVersion = undefined
        break
      }
      if (res.ok) {
        const parsed = await res.json() as AaResponse
        if (!Array.isArray(parsed.data)) throw new Error('Unexpected AA response: missing data array')
        body = parsed
        break
      }
      const msg = (await res.text()).slice(0, 250)
      if (res.status === 401 || res.status === 403) {
        throw new Error(`Artificial Analysis access rejected (HTTP ${res.status}): ${msg}`)
      }
      if (res.status === 429) throw new Error(`Artificial Analysis quota exhausted; Retry-After: ${res.headers.get('retry-after') ?? 'unknown'}`)
      if (res.status < 500) {
        throw new Error(`Artificial Analysis returned HTTP ${res.status}: ${msg}`)
      }
      if (attempt === 4) throw new Error(`Artificial Analysis HTTP ${res.status} after retries: ${msg}`)
      const backoff = 1500 * 2 ** (attempt - 1)
      log(`  AA HTTP ${res.status}; retrying in ${backoff}ms`)
      await new Promise(resolve => setTimeout(resolve, backoff))
    }
    if (!body) continue // Free fallback changed the endpoint.

    if (typeof body.intelligence_index_version !== 'number' || !Number.isFinite(body.intelligence_index_version) || body.intelligence_index_version <= 0) {
      throw new Error('AA response missing valid Intelligence Index version')
    }
    if (intelligenceVersion !== undefined && intelligenceVersion !== body.intelligence_index_version) {
      throw new Error('AA Intelligence Index version changed during pagination; refusing mixed cohort')
    }
    intelligenceVersion = body.intelligence_index_version
    tier = body.tier ?? tier
    if (!body.pagination || body.pagination.page !== page || typeof body.pagination.has_more !== 'boolean') {
      throw new Error('AA response missing valid pagination; refusing partial import')
    }
    models.push(...body.data)
    if (!body.pagination?.has_more) break
    page++
    if (page > 100) throw new Error('AA pagination exceeded 100 pages; refusing partial import')
  }
  if (intelligenceVersion === undefined) throw new Error('AA response missing index version')
  return { models, intelligenceVersion, tier }
}

/**
 * Fetch the AA models endpoint and upsert task + speed + latency rows. Always
 * ingests the whole source (cohort-safe). Idempotent via the snapshot unique
 * constraint.
 */
export async function ingestArtificialAnalysis(opts: IngestOptions = {}): Promise<IngestResult> {
  const log = opts.log ?? noopLog

  log('Pulling Artificial Analysis snapshot...')
  const { models, intelligenceVersion, tier } = await fetchModels(log)
  log(`  ${models.length} models received`)

  const snapshotDate = new Date().toISOString().slice(0, 10)
  const rows = buildAaSnapshotRows(models, snapshotDate, intelligenceVersion)
  const coverage = validateAaCoverage(models, rows, intelligenceVersion)
  const diagnostics = { tier, intelligenceVersion, performanceVersion: 3, models: models.length, coverage }
  console.info('[aa-ingest] coverage', JSON.stringify(diagnostics))
  log(`  ${rows.length} snapshot rows to upsert (date ${snapshotDate})`)

  const { inserted, unmatched, duplicatesRemoved, conflictingKeys } = await ingestSnapshot(rows)

  const { autoMatched, stillUnmatched } = await autoMatchUnmatched('artificialanalysis', unmatched, log)

  return { source: 'artificialanalysis', fetched: rows.length, inserted, autoMatched, unmatched: stillUnmatched, snapshotDate, duplicatesRemoved, conflictingKeys }
}
