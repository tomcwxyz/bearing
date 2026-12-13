import type { SnapshotRow } from '../benchmarks'

// Methodology-specific categories preserve the old median measurements.
// No fallback to legacy fields: null in v3 means unmeasured, not zero.
export interface AaModel {
  id: string
  slug: string
  name: string
  release_date?: string | null
  evaluations?: Record<string, number | null | undefined> | null
  performance_v3?: {
    mean_output_tokens_per_second?: number | null
    mean_time_to_first_token_seconds?: number | null
    mean_time_to_first_answer_token_seconds?: number | null
  } | null
}

const EVALUATIONS: Record<string, string> = {
  artificial_analysis_finance_and_accounting_index: 'aa_finance_accounting',
  artificial_analysis_strategy_and_ops_index: 'aa_strategy_ops',
  artificial_analysis_legal_index: 'aa_legal',
  artificial_analysis_healthcare_and_medical_index: 'aa_healthcare_medical',
  artificial_analysis_engineering_index: 'aa_engineering',
  artificial_analysis_economics_index: 'aa_economics',
  artificial_analysis_math_index: 'aa_math',
  terminalbench_v4_1: 'terminalbench_v4_1',
  frontiercode_v2_0: 'frontiercode_v2_0',
  automationbench_aa: 'automationbench_aa',
  aa_omniscience_index: 'aa_omniscience_index',
  aa_omniscience_accuracy: 'aa_omniscience_accuracy',
  aa_omniscience_non_hallucination_rate: 'aa_omniscience_non_hallucination_rate',
  aa_briefcase_elo: 'aa_briefcase_elo',
  gdp_pdf: 'gdp_pdf',
  hle_diamond: 'hle_diamond',
  gpqa_diamond: 'gpqa_diamond',
  critpt_v2_hard: 'critpt_v2_hard',
  terminalbench_science: 'terminalbench_science',
  terminalbench_v2_1: 'terminalbench_v2_1',
  tau2_telecom: 'tau2_telecom',
  tau_banking: 'tau_banking',
  aa_lcr: 'lcr',
  mmlu_pro: 'mmlu_pro',
  gpqa: 'gpqa',
  hle: 'hle',
  livecodebench: 'livecodebench',
  scicode: 'scicode',
  aime_25: 'aime_25',
  math_500: 'math_500',
  ifbench: 'ifbench',
  tau2: 'tau2',
  terminalbench_hard: 'terminalbench_hard',
}

export function aaIntelligenceCategory(version: number): string {
  return 'aa_intelligence_v' + version
}

export function buildAaSnapshotRows(models: AaModel[], snapshotDate: string, version: number): SnapshotRow[] {
  const rows: SnapshotRow[] = []
  const categories = {
    ...EVALUATIONS,
    artificial_analysis_intelligence_index: aaIntelligenceCategory(version),
  }
  for (const model of models) {
    if (typeof model.name !== 'string' || !model.name.trim()) throw new Error('AA model missing name')
    const add = (category: string, value: unknown, signalType: 'task' | 'speed' | 'latency' = 'task') => {
      if (typeof value !== 'number' || !Number.isFinite(value)) return
      if (signalType !== 'task' && value < 0) return
      rows.push({
        source: 'artificialanalysis',
        sourceCategory: category,
        sourceModelName: model.name,
        rawScore: value,
        voteCount: null,
        snapshotDate,
        signalType,
        ...(signalType === 'latency' ? { lowerIsBetter: true } : {}),
      })
    }
    for (const [key, category] of Object.entries(categories)) add(category, model.evaluations?.[key])
    const p = model.performance_v3
    add('aa_speed_v3', p?.mean_output_tokens_per_second, 'speed')
    add('aa_ttft_v3', p?.mean_time_to_first_token_seconds, 'latency')
    // Store separately; do not blend this with TTFT or select it accidentally.
    add('aa_ttfa_v3', p?.mean_time_to_first_answer_token_seconds, 'latency')
  }
  return rows
}

/** Fail before touching the database if a headline category disappears completely. */
export function validateAaCoverage(models: AaModel[], rows: SnapshotRow[], version: number): Record<string, number> {
  if (models.length === 0) throw new Error('AA returned no models')
  const coverage: Record<string, number> = {}
  const names = new Map<string, Set<string>>()
  for (const row of rows) {
    const set = names.get(row.sourceCategory) ?? new Set<string>()
    set.add(row.sourceModelName)
    names.set(row.sourceCategory, set)
  }
  for (const [category, set] of names) coverage[category] = set.size
  for (const category of [aaIntelligenceCategory(version), 'aa_speed_v3', 'aa_ttft_v3']) {
    if (!coverage[category]) throw new Error('AA missing required category: ' + category)
  }
  return coverage
}
