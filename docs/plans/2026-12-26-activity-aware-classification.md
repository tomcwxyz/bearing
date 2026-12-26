# Bearing: activity-aware classification and evidence-led routing

**Status:** Proposed development plan  
**Date:** 26 December 2026  
**Scope:** Bearing classifier, recommendation engine, evidence, evaluation and results experience  
**Working title:** Activity-aware Bearing

## 1. Purpose

Bearing currently takes a description of a task and recommends AI models based on task fitness, operational constraints and the user's priorities. This remains valuable, but the current abstraction describes what the model is asked to do more effectively than the human activity it supports.

The next development phase should distinguish:

- the real-world work or personal activity being undertaken;
- the intended outcome and constituent AI operations;
- the relationship between the human and the AI;
- the level of assurance, privacy and oversight required;
- the model, endpoint, reasoning configuration and workflow best suited to that combination.

The objective is not simply a more detailed classifier. It is demonstrably better, explainable recommendations, including occasions when a conventional tool, human judgement or a hybrid workflow is preferable to an LLM.

## 2. Research rationale

Google's *Useful, Ubiquitous, Uneven: Findings from Google's AI & Economy ATLAS 2.0* (December 2026) studies 60 million de-identified interactions across 151 countries. In Figure 2.4, 250 of 2,083 task-linked O*NET Detailed Work Activities (DWAs) account for 73.2% of observed work-related AI interactions and are present in 78.2% of occupations. This makes cross-occupational activities a useful unit of analysis, as opposed to classifying by profession. The report also highlights the breadth of non-work use and the importance of collaborative rather than purely autonomous work.

ATLAS uses de-identified interaction summaries, semantic clustering (OCTO), hierarchical taxonomy mapping and validation. It uses O*NET 30.2 for work and the American Time Use Survey (ATUS) for non-work. Bearing can adopt the methodological principles without reproducing the scale or collecting comparable personal telemetry.

**Important limitation:** ATLAS measures observed usage of sampled Google products, not task success, model suitability, productivity or representative demand across all AI tools. It excludes several enterprise surfaces. Its usage distribution should prioritise research coverage, not determine recommendation weights or exclude less frequent activities. Taxonomy and endpoint changes also complicate comparisons over time.

Sources:

- [ATLAS 2.0 report](https://ai.google/static/documents/GoogleATLAS2.0.pdf), especially pp. 7, 15–18 and 51.
- [ATLAS methodology](https://economy.ai.google/atlas/methodology/).
- [O*NET 30.2 DWA reference](https://www.onetcenter.org/dictionary/30.2/excel/dwa_reference.html).
- [O*NET 30.2 task statements](https://www.onetcenter.org/dictionary/30.2/excel/task_statements.html).

## 3. Current system and limitations

Bearing has thirteen canonical task types: summarise, extract, generate, comms, code, math, reasoning, analyse, research, qa, translate, conversation and embedding. These classify principally by intended output. Existing capabilities, complexity, sensitivity, latency, token-length estimates, recurrence, volume, agentic behaviour, clarification and pipeline stages are valuable and should be preserved.

The classifier uses a constrained tool schema and runtime validation with one repair attempt. The recommendation input maps persisted classifications onto a deterministic scoring contract; task fitness and benchmark evidence are blended subject to coverage and reliability. Catalogue confidence is already distinguished from ranking.

Relevant implementation:

- `src/prompts/classify.md`, `src/lib/classification.ts`, `src/lib/classification-schema.ts`
- `src/lib/registry.ts`, `src/lib/benchmarks.ts`, `src/lib/scoring.ts`
- `src/features/recommendations/scoring-input.ts`, `src/features/recommendations/service.ts`
- `src/evaluation/classifier-cases.ts`, `src/evaluation/classifier-evaluation.ts`
- `docs/operations/2026-09-16-classifier-baseline.md`
- `docs/plans/2026-09-13-recommendation-evidence.md`

| Limitation | Consequence |
|---|---|
| Broad task types and unstructured subtype | Interview interpretation, financial modelling and report critique can share the same initial analysis score. |
| Binary agentic flag | Tutoring, collaborative thinking, independent execution and automated decisions are conflated. |
| Coarse complexity and context classifications | Volume, reasoning difficulty, ambiguity and risk are conflated; the fixed long-context threshold ignores actual input and output requirements. |
| Fixed reasoning/agentic quality boosts | Feature presence can stand in for demonstrated performance. |
| Pipeline detection based heavily on different task types | Draft-review-revise or independent verification may be beneficial even where operations share a canonical type. |
| Benchmark mappings at broad task level | General reasoning scores can dominate specialised tasks without direct supporting evidence. |
| Self-reported classifier confidence | It is not calibrated uncertainty and should not be represented as probability of correctness. |
| Model rather than configuration recommendations | Effort level, harness, endpoint, tools, latency, reasoning-token expenditure and total execution cost can vary substantially within one model. |
| Operational constraints as inferred defaults | Unknown sensitivity, workload size and consequence of error can be mistaken for evidence of low risk. |

The September 2026 production evaluation reported 28 cases (26 completed), 83.3% task-type accuracy and 80.7% field accuracy. Both initially failed pipeline probes subsequently passed focused reruns after schema repair. This is a historical baseline, not a current performance claim.

## 4. Proposed classification architecture

Use two linked layers, not a replacement of the existing thirteen types:

1. **Human activity**: what the person is trying to accomplish. A versioned, manageable Bearing activity taxonomy links to external classifications where appropriate.
2. **AI operation(s)**: what the model must do to contribute. Preserve the current canonical types and capabilities at the top level and per stage for compatibility with model fitness and benchmark mappings.

Add independent contextual facets:

| Facet | Proposed representation |
|---|---|
| Activity and context | Primary activity, optional secondary activities, work / personal / learning / mixed / unknown context; optional domain |
| Intended outcome | Short task-focused summary and deliverable |
| Working mode | Learn, explore, collaborate, assist, review, delegate, automate; primary and optional secondary; unknown permitted |
| Complexity | Reasoning, ambiguity, specialist knowledge, input scale and execution steps as separate dimensions |
| Assurance | Evidence/citations, reproducibility, structured validation, independent verification, human approval; required or optional |
| Risk | Consequence of error, reversibility, external side effects, sensitivity and regulatory constraints; do not infer regulatory compliance from domain |
| Technical constraints | Modalities, required tools, context budget, token ranges, throughput, latency, languages, environment and deployment restrictions |
| Uncertainty | Unknown and inferred fields distinguished from explicit user-provided requirements; alternatives and focused clarifications |

Keep work/personal classification context, not a compulsory split into two separate products. Learning occurs in both. Do not infer occupation, identity or sensitive demographics unnecessarily.

### 4.1 Seed taxonomy (proposed)

Start with approximately 40–60 practical activities in these families, then refine from pilot evidence. The following is an illustrative seed rather than an agreed final list.

| Family | Candidate activities |
|---|---|
| Research and knowledge | Evidence synthesis, literature review, fact-checking, information discovery, knowledge organisation, document retrieval |
| Writing and communication | Drafting, editing, audience adaptation, proofreading, creative writing, voice and style adaptation |
| Software and technical work | Implementation, debugging, code review, architecture, testing, systems operations, agentic engineering |
| Data and analysis | Extraction, cleaning, qualitative interpretation, quantitative analysis, visualisation, statistical modelling |
| Learning and development | Tutoring, explanation, skills practice, coaching, assessment and feedback |
| Planning and decisions | Options appraisal, prioritisation, scenario exploration, strategic planning, risk assessment |
| Operations and services | Administration, customer support, monitoring, compliance support, recurring automation |
| Creative and design | Ideation, visual design, design critique, prototyping |
| Everyday and personal activities | Household planning, practical troubleshooting, leisure research, personal organisation |

Each activity needs a stable ID, definition, inclusion/exclusion examples, parent family, possible AI operations and external references. Maintain an explicit unmapped/unknown state. Do not assign external codes unless verified against a pinned source release. Because mapping is many-to-many, retain mapping confidence and reviewer provenance. Use O*NET DWAs/IWAs where appropriate; evaluate ATUS and other non-work taxonomies for fit rather than automatically importing them. Attribute and licence source data; keep taxonomy version separate from code version. ATLAS's most frequent activities can guide fixture coverage where data are available, but the pilot must represent other domains and long-tail tasks.

### 4.2 Example: evaluating a community programme

User request: compare interview accounts from a resilience programme, identify common themes and produce a report.

- Activity: programme evaluation; associated activities qualitative analysis and reporting.
- AI operations: extract evidence -> analyse themes -> generate a report.
- Working mode: collaboration or review, to be clarified if not explicit.
- Assurance: trace themes back to source excerpts; separate inference from reported experiences; record contradictory evidence.
- Constraints: possible personal information, document length, whether third-party processing is permitted.
- Candidate workflow: secure redaction or local processing where required, structured extraction, analytical synthesis, human review and writing. A single model may suffice; split only when measured benefits justify it.

The recommendation should explain how those distinctions changed the suggested workflow. It should never assume a human review requirement has already been satisfied.

## 5. Classification pipeline and implementation

### 5.1 Versioned contract

Add a typed, runtime-validated activity profile alongside the legacy classification. Example conceptual shape (the precise schema should be finalised against existing migration conventions):

```json
{
  "schema_version": "activity-profile-v1",
  "taxonomy_version": "bearing-activities-v0.1",
  "activity_id": "data.qualitative_analysis",
  "secondary_activity_ids": ["writing.report_drafting"],
  "context": "work",
  "working_mode": "collaborate",
  "domain": "social_research",
  "intended_outcome": "Evidence-led programme evaluation",
  "assurance": ["source_traceability", "human_review"],
  "risk": { "consequence": "moderate", "sensitivity": "unknown" },
  "uncertain_fields": ["sensitivity", "input_token_budget"],
  "operations": [
    { "type": "extract", "purpose": "Identify relevant evidence" },
    { "type": "analyse", "purpose": "Interpret themes and exceptions" },
    { "type": "generate", "purpose": "Produce a report" }
  ]
}
```

This example is proposed, not an existing production payload. No migration should automatically label or reprocess historical prompts. Record source (explicit, inferred, clarified), classifier/model/prompt versions and taxonomy version. Add nullable profile data and separate shadow-run records following the existing SQL migration workflow; preserve existing task IDs, recommendations, selections and historical results.

Suggested modules (names indicative):

- `src/lib/activity-taxonomy/`: registry, lookup, crosswalk and validation;
- `src/lib/activity-classification/`: prompt construction, classification schema, candidate retrieval, ambiguity and clarification policy;
- `src/lib/activity-evidence/`: evidence mappings and scoring inputs;
- `src/evaluation/activity-classification/`: fixtures, independent labels, metrics and regression harness;
- `src/features/recommendations/`: adapter and shadow scoring/profiles;
- existing admin evaluation and results views: comparison, explanation and evidence confidence.

Keep schema constants, prompts and validation aligned. Reuse the current classifier client and boundary where sensible; make the classifier model configurable and record its version. Do not replace a working provider solely because ATLAS used Gemini.

### 5.2 Classification strategy

Prototype and compare:

- A single structured call with canonical operations and a modest activity taxonomy.
- A hierarchical approach: produce a task-focused summary, select candidate families, then classify against a short list of relevant activities. Use local lookup or embeddings for candidate retrieval if justified by measured performance, and a constrained model decision rather than sending all external codes in each request.
- Deterministic extraction of explicitly stated technical constraints and user corrections, overriding classifier guesses.

Supply positive/negative label examples and disambiguation rules; test shuffled option order. Allow abstention and user correction. Ask at most a small number of high-value questions where uncertainty could change the recommendation: e.g. whether external processing is permitted, whether the user wants to learn or delegate, or whether citations and review are compulsory. Prefer proceeding with a clearly stated assumption for low-impact uncertainty.

A workflow is not automatically a multi-model pipeline. Produce a logical operation graph first, then consider single model, repeated calls, independent reviewer, specialist models and non-LLM tools against estimated cost, latency, quality and assurance. Include same-type stages and dependencies. Keep embedding and generation model classes separate.

### 5.3 Privacy and data governance

- Do not collect raw prompts or personal data for taxonomy discovery by default.
- Use synthetic, licensed public or explicitly opted-in, appropriately de-identified examples; minimise retention and access.
- Minimise task summaries, redact identifiers where feasible, and avoid sending confidential prompts to additional providers solely for evaluation or clustering.
- Keep shadow testing on eligible synthetic or opted-in traffic. Document lawful basis, processing arrangements, retention/deletion and aggregation thresholds before wider collection.
- Treat unknown sensitivity as uncertainty; hard deployment/processing requirements must not be traded away by model quality. Do not claim a model is compliant based on a provider-level privacy score.
- Record classification version, profile corrections, metrics and decision reasons without retaining unnecessary personal content.

Google's cluster suppression, staged summarisation and separation of raw interaction data are principles worth learning from, not a claim that Bearing already implements differential privacy.

## 6. Evidence and recommendation changes

### 6.1 Activity-to-evidence mapping

Create an inspectable mapping registry, with activity ID, source/category/evaluation version, targeted capability, applicability conditions, direct/proxy status, weighting rationale, configuration, provenance and freshness.

Examples:

| Activity | Desired evidence |
|---|---|
| Evidence synthesis | Grounding, claim-to-source accuracy, citation fidelity |
| Qualitative interpretation | Appropriate coding, theme consistency, source traceability and contradictory evidence |
| Debugging | Repository-level bug fixing, tests passing, regression avoidance |
| Extraction | Valid schema, field-level accuracy, missing-value handling |
| Writing/editing | Instruction adherence, semantic preservation, tone and audience suitability |
| Tutoring | Explanatory quality, useful scaffolding, misconception correction |
| Decision support | Calibration, reasoning, adverse-case handling, justified uncertainty |
| Automation | Tool completion, recovery, permission adherence, cost per successful run |

A benchmark should only affect an activity when its relevance is supported. Keep broader canonical fitness as fallback and disclose sparse evidence. Do not extrapolate specialist scores from general intelligence or from ATLAS usage frequency. Preserve source/version/cohort normalisation and avoid silently matching different effort levels or model variants.

### 6.2 Scoring and configurations

Initially keep legacy scoring untouched. Compare candidate rankings under a proposed activity-derived evidence blend using existing reliability controls. Expose activity fit separately from evidence confidence; insufficient evidence must be visibly different from poor measured performance. No blanket penalty or bonus based on popularity or occupation.

After evaluation, consider:

- explicit capability and deployment hard filters;
- token-range estimates using actual input, expected output, reasoning overhead and headroom, instead of a universal context threshold;
- configuration-specific evidence (model, effort, endpoint, harness, tools and evaluation conditions);
- actual latency and expected cost per successful task, including retries and verification, where available;
- evidence-led rather than fixed reasoning and agentic boosts;
- non-LLM or human-only recommendations when justified.

Retain user priorities (quality, cost, speed, capability, privacy, sustainability, transparency), routing constraints and visible trade-offs. Introduce configuration records only for supported variants. Recommendations must distinguish catalogue presence, measured performance and runtime routability.

### 6.3 Results experience

Keep the entry experience simple: one natural-language task description, then relevant clarifications. Show an editable summary ("We understood your work as…"), the primary activity, working mode and material constraints. Present why a model/configuration fits, the evidence and uncertainties, realistic costs and alternative workflows. Make taxonomy detail optional; users should not need to understand O*NET codes to use Bearing.

## 7. Evaluation design and launch gates

Build a 250–500-case corpus with a documented sampling plan, not a copied list of popular prompts. Cover high-volume ATLAS activity families, underrepresented professional and personal uses, multilingual and accessibility scenarios, complex pipelines, same-type multi-stage tasks, missing/contradictory constraints, sensitive inputs, and no-LLM cases. Include matched pairs with the same canonical operation but different working mode, risk or assurance. Ensure training/prompt-development and held-out cases are separate; group near-duplicates to avoid leakage.

Include a subset independently labelled by at least two reviewers with disagreement recorded and adjudicated. Permit multiple valid labels for genuine ambiguity. Keep synthetic and human-reviewed results separate. Record cost, latency, token consumption and versions for every run; repeat stochastic evaluations.

| Metric | Method / proposed release gate |
|---|---|
| Contract validity | 100% valid or explicit abstention/repair path on fixture runs; zero malformed persisted records |
| Canonical type | No material regression against a freshly rerun legacy classifier on identical held-out cases |
| Activity/family accuracy | Report exact and hierarchical agreement, per-family macro scores, confusion matrix and uncertainty; provisional target 85% family agreement, 75% leaf agreement on adjudicated cases, subject to baseline review |
| Clarification/abstention | Measure precision/recall and question burden; no unsafe confident assumptions in safety-critical fixtures |
| Hard requirements | Zero observed critical violations on the dedicated test suite; any such violation blocks rollout |
| Recommendation quality | Blinded paired review of legacy vs candidate top-three and workflows, with a predefined rubric; target positive preference difference with uncertainty intervals, no meaningful regression for protected constraints or key activity groups |
| Calibration | Reliability bins and abstention-error trade-offs; do not call model self-rating a probability without calibration evidence |
| Cost/latency | Report medians and p95 against legacy; agree budget before real-traffic testing; fail safely to legacy |
| Adoption/UX | Track optional corrections and whether recommendations are understandable/useful, without collecting prompts by default |

Thresholds are proposed engineering targets, not current measurements or statistical guarantees. Use a fresh legacy baseline, review class imbalances and sample sizes and agree the gates before the final held-out run. Evaluate actual task outcomes where practical using reproducible tests, not solely reviewer preference. Do not tune on the final test set.

## 8. Implementation roadmap

| Phase | Work and deliverables | Exit criteria |
|---|---|---|
| **0. Baseline and design** | Document decisions; rerun current evaluator; audit data paths, existing schema versions and privacy; define launch metrics and budget | Baseline recorded, profile/compatibility contract approved |
| **1. Taxonomy** | Versioned seed families and activities, external crosswalk, definitions, examples, fixture matrix | Valid IDs and mappings; reviewed taxonomy; unknown path |
| **2. Profile shadow classifier** | Implement validation, candidate retrieval/selection, explicit vs inferred fields, uncertainty and clarification; run synthetic shadow comparisons | Legacy scoring unchanged; no malformed records; comparison report |
| **3. Evaluation corpus** | Build and independently label 250–500 cases; measure robustness, option-order bias, uncertainty, costs and pipeline behaviour | Held-out corpus and metrics published with limitations; gate review |
| **4. Evidence mappings** | Map benchmark categories to selected activities; introduce configuration identities and evidence-gap reporting | Reviewed mappings; no cross-variant contamination; explainable coverage |
| **5. Shadow recommendations** | Rank with both legacy and activity-aware inputs; evaluate workflow alternatives, cost, latency and risks | Blinded evaluation demonstrates improvement without critical regressions |
| **6. Preview and controlled rollout** | Editable profile UX, explanations, feature flags, admin monitoring, limited eligible pilot | User corrections work, agreed gates satisfied, rollback rehearsed |
| **7. Expansion** | Roll out gradually; develop first Bearing-owned activity evaluations; refine taxonomy from evidence; investigate shared vocabulary with RACK and CRUX | Ongoing evidence refresh, regression checks and change control |

Phases 1–3 can overlap after the contract is agreed. Indicative effort: 1–2 weeks for design, taxonomy and initial fixtures; 2–3 for classifier/evaluation; 2–3 for evidence and shadow ranking; 1–2 for preview and rollout. This is a planning estimate, not a delivery commitment. Allow additional time for human labels, benchmark availability and privacy review.

## 9. Backlog for the first implementation tranche

- [ ] Document activity profile contract, taxonomy versioning and migration strategy.
- [ ] Refresh and record the legacy classifier baseline with task-level results.
- [ ] Create seed activity registry and O*NET reference crosswalk (with attribution).
- [ ] Add unit tests for IDs, ambiguous labels, mappings, schema and legacy compatibility.
- [ ] Create initial 100-case synthetic fixture set; expand and independently label to 250–500.
- [ ] Implement opt-in/fixture-only shadow classifier and comparison report.
- [ ] Test classifier variants, option-order sensitivity and correction/abstention.
- [ ] Review retention, redaction and third-party processing before any real-prompt shadow testing.
- [ ] Define activity evidence-mapping format and curate a small representative set.
- [ ] Compare legacy vs candidate recommendations in shadow mode and review launch gates.

## 10. Operational controls and rollback

Develop on a feature branch and use isolated test data/preview environments for schema changes. Keep migrations additive and backwards compatible. CI must cover unit/integration tests, fixture schema, legacy scoring invariance when activity-aware mode is off, and versioned evidence mappings. Run network-dependent evaluations explicitly, with cost limits.

Use separate feature flags for profile generation, shadow scoring and user-facing ranking. Default all new production behaviour off until reviewed. Any schema, provider, prompt or taxonomy revision requires versioned comparison; a failed profile or unavailable evidence should preserve the previous safe recommendation path (subject to hard constraints), not silently make up scores. Revert ranking flag immediately if risk, latency, cost or quality regressions emerge. Preserve historical decisions and evidence rather than rewriting them.

## 11. Relationship with RACK and CRUX

A shared vocabulary could eventually allow Bearing to help choose an appropriate AI contribution, RACK to support the corresponding working practice, and CRUX to record the workflow, oversight and evidence. Design stable activity and working-mode identifiers and a documented export structure, but do not couple the three products or introduce a mandatory new service in this phase. Any integration of user-level data requires a separate consent and governance design.

## 12. Decisions to resolve before implementation

- Whether to use one shared work/personal taxonomy with context facets (recommended) or separate branches.
- The final seed activities and which external non-work taxonomy to reference.
- Human working mode boundaries and representation of multiple modes.
- What constitutes material evidence for each activity, particularly subjective/qualitative tasks.
- Acceptable cost, latency and error thresholds for shadow and live routing.
- What opt-in evidence can be retained and how users control correction and deletion.
- Whether to support non-LLM routes in the first user-facing release or stage that capability separately.

**Recommendation:** approve the taxonomy, evaluation and shadow-classifier work first. Do not switch the live ranking algorithm until activity-aware recommendations have demonstrated a measurable benefit. The research motivates this hypothesis; it does not validate the proposed categories or prove that the new system will outperform the existing one.
