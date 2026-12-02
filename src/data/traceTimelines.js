// Fabricated per-trace event timelines for the "click a trace" detail panel.
// See overviewStats.js / CLAUDE.md — same rationale: deterministic, seeded,
// not real data.
import { VARIANT_IDS } from './variants.js'
import { AVG_THROUGHPUT_DAYS } from './traceCollection.js'

function seededRandom(seed) {
  let s = seed % 233280
  if (s <= 0) s += 233280
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function buildOffsets(count, totalDays, seed) {
  const rand = seededRandom(seed)
  const gaps = Array.from({ length: count - 1 }, () => 0.3 + rand())
  const gapSum = gaps.reduce((a, b) => a + b, 0)
  const totalHours = totalDays * 24
  const offsets = [0]
  let elapsed = 0
  for (const g of gaps) {
    elapsed += (g / gapSum) * totalHours
    offsets.push(Math.round(elapsed * 10) / 10)
  }
  return offsets
}

export function formatOffset(hours) {
  if (hours === 0) return 'Start'
  if (hours < 24) return `+${Math.round(hours)}h`
  const d = Math.floor(hours / 24)
  const h = Math.round(hours % 24)
  return h === 0 ? `+${d}d` : `+${d}d ${h}h`
}

// Total trace duration (days) per variant: identical for all variants, the
// log-wide average (AVG_THROUGHPUT_DAYS), so a trace's duration says nothing
// about how critical its deviations are (see traceCollection.js). The seeds
// below only vary how that time is spread over the events.
const TRACE_DURATION_DAYS = Object.fromEntries(Object.values(VARIANT_IDS).map((id) => [id, AVG_THROUGHPUT_DAYS]))

const SEEDS = {
  [VARIANT_IDS.DEVIATION_A]: 71,
  [VARIANT_IDS.DEVIATION_B]: 72,
  [VARIANT_IDS.CONFORMANT]: 73,
  [VARIANT_IDS.DEVIATION_C]: 74,
  [VARIANT_IDS.DEVIATION_D]: 75,
}

export function getTraceTimeline(variantId, trace) {
  const totalDays = TRACE_DURATION_DAYS[variantId] ?? AVG_THROUGHPUT_DAYS
  const offsets = buildOffsets(trace.length, totalDays, SEEDS[variantId] ?? 70)
  return {
    totalDays,
    events: trace.map((activity, i) => ({ activity, offsetHours: offsets[i] })),
  }
}
