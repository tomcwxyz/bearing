import { describe, expect, it } from 'vitest'
import { buildAaSnapshotRows, validateAaCoverage, type AaModel } from '../ingest/artificialanalysis-evidence'
import { benchmarkTasks } from '../benchmarks'

const date = '2026-12-07'
const model: AaModel = {
  id: 'example', slug: 'example', name: 'Example',
  evaluations: {
    artificial_analysis_intelligence_index: 32,
    artificial_analysis_coding_index: 99,
    artificial_analysis_agentic_index: 88,
    artificial_analysis_finance_and_accounting_index: 42,
    frontiercode_v2_0: 0.216,
    terminalbench_v4_1: 0.409,
    aa_omniscience_non_hallucination_rate: 0.611,
    aa_omniscience_accuracy: 0,
  },
  performance_v3: {
    mean_output_tokens_per_second: 62,
    mean_time_to_first_token_seconds: 3.45,
    mean_time_to_first_answer_token_seconds: 79.11,
  },
}

describe('Artificial Analysis Performance v3', () => {
  it('uses v3 means, separately versions scores and inverts latency', () => {
    const rows = buildAaSnapshotRows([model], date, 5)
    const byCategory = Object.fromEntries(rows.map(row => [row.sourceCategory, row]))
    expect(byCategory.aa_speed_v3.rawScore).toBe(62)
    expect(byCategory.aa_ttft_v3).toMatchObject({ rawScore: 3.45, lowerIsBetter: true })
    expect(byCategory.aa_ttfa_v3).toMatchObject({ rawScore: 79.11, lowerIsBetter: true })
    expect(byCategory.aa_intelligence_v5.rawScore).toBe(32)
    expect(byCategory.aa_finance_accounting.rawScore).toBe(42)
    expect(byCategory.frontiercode_v2_0.rawScore).toBe(0.216)
    expect(byCategory.aa_omniscience_accuracy.rawScore).toBe(0)
    expect(byCategory.aa_coding).toBeUndefined()
    expect(byCategory.aa_agentic).toBeUndefined()
    expect(byCategory.aa_speed).toBeUndefined()
  })

  it('does not fall back to old medians or interpret missing values as zero', () => {
    const noV3 = { ...model, performance_v3: null, performance: { median_output_tokens_per_second: 80 } }
    const rows = buildAaSnapshotRows([noV3], date, 5)
    expect(rows.some(row => row.signalType !== 'task')).toBe(false)
    expect(() => validateAaCoverage([noV3], rows, 5)).toThrow('aa_speed_v3')
    const partial = { ...model, performance_v3: { mean_output_tokens_per_second: 62, mean_time_to_first_token_seconds: 3.45, mean_time_to_first_answer_token_seconds: null } }
    expect(validateAaCoverage([partial], buildAaSnapshotRows([partial], date, 5), 5)).not.toHaveProperty('aa_ttfa_v3')
  })

  it('handles the Free headline shape and version changes', () => {
    const free = { ...model, evaluations: { artificial_analysis_intelligence_index: 32, artificial_analysis_legal_index: null } }
    const rows = buildAaSnapshotRows([free], date, 5.1)
    expect(validateAaCoverage([free], rows, 5.1)).toMatchObject({ 'aa_intelligence_v5.1': 1, aa_speed_v3: 1, aa_ttft_v3: 1 })
    expect(rows.some(row => row.sourceCategory === 'aa_legal')).toBe(false)
    expect(() => validateAaCoverage([], [], 5.1)).toThrow('no models')
  })

  it('does not map retired or specialist indices to general tasks', () => {
    expect(benchmarkTasks('artificialanalysis', 'aa_coding')).toBeUndefined()
    expect(benchmarkTasks('artificialanalysis', 'aa_agentic')).toBeUndefined()
    expect(benchmarkTasks('artificialanalysis', 'aa_intelligence_v5.1')).toEqual(['reasoning', 'analyse', 'qa'])
    expect(benchmarkTasks('artificialanalysis', 'frontiercode_v2_0')).toEqual(['code'])
    expect(benchmarkTasks('artificialanalysis', 'aa_finance_accounting')).toBeUndefined()
  })
})
