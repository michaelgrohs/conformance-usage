// Fabricated per-trace dataset ("the event log") backing the Overview
// dashboard, the activity/deviation detail panels, and the global activity
// filter's AND/NOT narrowing. See CLAUDE.md "Data sourcing": entirely
// synthetic, generated deterministically via a seeded generator so it's
// stable across reloads/builds — not derived from the Qualtrics data or the
// paper's actual results.
//
// The log consists of exactly the five explorable variants (variants.js):
// every record is one execution of one of them, and only how often each
// variant occurs is chosen here (VARIANT_FREQUENCIES). Everything else —
// conformance rate, activity frequencies, deviation frequencies/histories/
// throughput — is derived from these records (see overviewStats.js and
// filtering.js), so all numbers in the tool agree with each other and with
// the variants a user can actually select.
import { VARIANT_IDS, variantList } from './variants.js'

const HISTORY_DAYS = 21

function seededRandom(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 48271) % 2147483647
    return (s - 1) / 2147483646
  }
}

function recentDates(days) {
  const dates = []
  const today = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    dates.push(d.toISOString().slice(0, 10))
  }
  return dates
}

// Spreads `total` across `days` with mild day-to-day variation (plus
// optional "spike" days), summing exactly to `total`.
function distributeCount(total, days, rand, spikeDays = []) {
  const weights = Array.from({ length: days }, (_, i) => 0.4 + rand() * 1.2 + (spikeDays.includes(i) ? 2.2 : 0))
  const weightSum = weights.reduce((a, b) => a + b, 0)
  const counts = weights.map((w) => Math.round((w / weightSum) * total))
  let diff = total - counts.reduce((a, b) => a + b, 0)
  let i = 0
  while (diff !== 0) {
    const idx = i % days
    if (diff > 0) {
      counts[idx]++
      diff--
    } else if (counts[idx] > 0) {
      counts[idx]--
      diff++
    }
    i++
  }
  return counts
}

// How often each variant occurs in the log, and the average throughput
// (days) of its executions. The only hand-chosen numbers in the log.
// Deliberately uninformative about criticality (the user's explicit
// choice): every variant has the same average throughput, and all four
// deviating variants occur equally often with the same seed (identical
// day-by-day history and throughput spread, no spike days). So neither
// frequency, history, nor throughput can make one deviation/variant look
// more critical than another — only what actually deviates can.
// Matching per-trace durations: traceTimelines.js.
export const AVG_THROUGHPUT_DAYS = 5.0
const DEVIATING_COUNT = 29
const DEVIATING_SEED = 22
const VARIANT_FREQUENCIES = {
  [VARIANT_IDS.CONFORMANT]: { count: 196, avgThroughputDays: AVG_THROUGHPUT_DAYS, seed: 11, spikeDays: [] },
  [VARIANT_IDS.DEVIATION_A]: { count: DEVIATING_COUNT, avgThroughputDays: AVG_THROUGHPUT_DAYS, seed: DEVIATING_SEED, spikeDays: [] },
  [VARIANT_IDS.DEVIATION_B]: { count: DEVIATING_COUNT, avgThroughputDays: AVG_THROUGHPUT_DAYS, seed: DEVIATING_SEED, spikeDays: [] },
  [VARIANT_IDS.DEVIATION_C]: { count: DEVIATING_COUNT, avgThroughputDays: AVG_THROUGHPUT_DAYS, seed: DEVIATING_SEED, spikeDays: [] },
  [VARIANT_IDS.DEVIATION_D]: { count: DEVIATING_COUNT, avgThroughputDays: AVG_THROUGHPUT_DAYS, seed: DEVIATING_SEED, spikeDays: [] },
}

export const HISTORY_DATES = recentDates(HISTORY_DAYS)
export const TOTAL_TRACES = Object.values(VARIANT_FREQUENCIES).reduce((sum, f) => sum + f.count, 0) // 312
export const CONFORMING_AVG_THROUGHPUT_DAYS = VARIANT_FREQUENCIES[VARIANT_IDS.CONFORMANT].avgThroughputDays

// Jitter centred on 0 (±0.8 d), rounded to 0.1 d; the leftover rounding error is spread
// as ±0.1 d over the first values. So each variant's average throughput is
// exactly avgThroughputDays (no drift that would show e.g. 4.9 vs 5.1).
function throughputs(count, mean, rand) {
  const raw = Array.from({ length: count }, () => (rand() - 0.5) * 1.6)
  const offset = raw.reduce((a, b) => a + b, 0) / count // centre the jitter on 0
  const tenths = raw.map((j) => Math.round((mean + j - offset) * 10))
  let residual = Math.round(mean * 10 * count) - tenths.reduce((a, b) => a + b, 0)
  for (let i = 0; residual !== 0; i = (i + 1) % count) {
    tenths[i] += Math.sign(residual)
    residual -= Math.sign(residual)
  }
  return tenths.map((t) => t / 10)
}

const records = []
for (const variant of variantList) {
  const freq = VARIANT_FREQUENCIES[variant.id]
  if (!freq) continue
  const rand = seededRandom(freq.seed)
  const daily = distributeCount(freq.count, HISTORY_DAYS, rand, freq.spikeDays)
  const times = throughputs(freq.count, freq.avgThroughputDays, rand)
  const activities = new Set(variant.trace)
  let n = 0
  daily.forEach((countOnDay, day) => {
    for (let i = 0; i < countOnDay; i++) {
      records.push({
        id: `${variant.id}-${n}`,
        variantId: variant.id,
        date: HISTORY_DATES[day],
        conforming: variant.conforming,
        throughputDays: times[n],
        trace: variant.trace,
        activities,
      })
      n++
    }
  })
}

export const traceCollection = records
