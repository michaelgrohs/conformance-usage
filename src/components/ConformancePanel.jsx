import { useState } from 'react'
import { GROUPS } from '../data/variants.js'
import { useHoverTooltip } from '../hooks/useHoverTooltip.js'

const DEVIATION_TIP = 'Click for this deviation’s frequency, history, and throughput impact'

// Matches the alignment table + legend as shown in guide_event_level.pdf /
// the Qualtrics export: a plain black-and-white grid, no color-coding by
// move type (the legend explains the move type via the A / >> notation
// itself, not via color). Non-sync cells belonging to a deviation are
// clickable — "details on demand" entered via this group's own
// representation (see CLAUDE.md).
function EventLevelView({ variant, onOpenDeviation }) {
  const alignment = variant.eventLevelAlignment
  const { tooltip, show, hide } = useHoverTooltip()
  return (
    <>
      <div className="table-scroll" onScroll={hide}>
        <table className="alignment-table">
          <tbody>
            <tr>
              <th scope="row">Trace</th>
              {alignment.map((move, i) => (
                <td
                  key={i}
                  className={move.deviationId ? 'is-clickable' : undefined}
                  onClick={move.deviationId ? () => onOpenDeviation(move.deviationId) : undefined}
                  onMouseEnter={move.deviationId ? (e) => show(e, DEVIATION_TIP) : undefined}
                  onMouseLeave={move.deviationId ? hide : undefined}
                >
                  {move.trace}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Model sequence</th>
              {alignment.map((move, i) => (
                <td
                  key={i}
                  className={move.deviationId ? 'is-clickable' : undefined}
                  onClick={move.deviationId ? () => onOpenDeviation(move.deviationId) : undefined}
                  onMouseEnter={move.deviationId ? (e) => show(e, DEVIATION_TIP) : undefined}
                  onMouseLeave={move.deviationId ? hide : undefined}
                >
                  {move.model}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {tooltip && (
        <div className="hover-tip-fixed" style={{ left: tooltip.x, top: tooltip.y }}>
          {tooltip.text}
        </div>
      )}
      {alignment.some((m) => m.deviationId) && (
        <p className="panel-hint">Click a highlighted move to see its frequency, history and throughput impact.</p>
      )}

      <table className="legend-table">
        <tbody>
          <tr>
            <th>Legend</th>
            <td>A</td>
            <td>&gt;&gt;</td>
            <td>C</td>
          </tr>
          <tr>
            <th />
            <td>A</td>
            <td>B</td>
            <td>&gt;&gt;</td>
          </tr>
          <tr>
            <th />
            <td>Synchronous move</td>
            <td>Model move</td>
            <td>Log move</td>
          </tr>
        </tbody>
      </table>
    </>
  )
}

function PatternPartText({ parts }) {
  return parts.map((part, i) => {
    if (part.style === 'i') return <em key={i}>{part.text}</em>
    if (part.style === 'u') return <u key={i}>{part.text}</u>
    return <span key={i}>{part.text}</span>
  })
}

// Matches the pattern-level diagnostic layout from guide_pattern_level.pdf /
// the Qualtrics export: a bold pattern label, a thin divider, and the
// description with activity fragments in italics and the deviation verb
// underlined. Each row is clickable — same "details on demand" destination
// as the corresponding event-level move pair (same deviationId).
function PatternLevelView({ variant, onOpenDeviation }) {
  if (variant.patternLevelDeviations.length === 0) {
    return <p className="panel-empty">No deviations were found — this trace conforms to the process model.</p>
  }
  return (
    <div className="pattern-list">
      {variant.patternLevelDeviations.map((d) => (
        <div
          className="pattern-row is-clickable"
          key={d.id}
          onClick={() => onOpenDeviation(d.id)}
          data-tooltip={DEVIATION_TIP}
        >
          <span className="pattern-label">{d.pattern}</span>
          <span className="pattern-divider" />
          <span className="pattern-description">
            <PatternPartText parts={d.parts} />
          </span>
        </div>
      ))}
    </div>
  )
}

// "How to read this": an unfoldable explanation of the representation, so
// participants can look the notation up again while they work. Wording
// follows guide_event_level.pdf / guide_pattern_level.pdf. Exists for both
// result representations alike (same button, same place); trace-only has
// no results panel at all, so nothing to explain there.
const EVENT_MOVES = [
  {
    top: 'A',
    bottom: 'A',
    name: 'Synchronous move',
    text: 'The activity in the trace matches the activity in the process model. The trace agrees with the model for this step.',
  },
  {
    top: '>>',
    bottom: 'B',
    name: 'Model move',
    text: 'An activity should have been executed according to the model but is missing in the trace: a skipped step, which is a deviation.',
  },
  {
    top: 'C',
    bottom: '>>',
    name: 'Log move',
    text: 'An activity is recorded in the trace but is not expected by the process model at this point: an unnecessary step, which is also a deviation.',
  },
]

const PATTERNS = [
  ['Insert', 'The trace contains an activity (or a sequence of activities) that should not have occurred at that point.'],
  ['Skip', 'The trace misses an activity (or a sequence of activities) that should have occurred at that point.'],
  ['Repeat', 'An activity (or a sequence of activities) that was executed in accordance with the model is undesirably executed again.'],
  ['Replace', 'An activity (or a sequence of activities) was executed instead of a different, required activity (or sequence).'],
  ['Swap', 'Two activities (or sequences of activities) were performed in the wrong order.'],
]

function ReadingGuide({ group }) {
  if (group === GROUPS.EVENT_LEVEL) {
    return (
      <div className="reading-guide">
        <p>
          A trace alignment is a two-row table. The upper row is the recorded trace (what actually happened), the
          lower row is the execution sequence of the process model (what should have happened). Each column is one
          move:
        </p>
        <dl className="reading-guide-list">
          {EVENT_MOVES.map((m) => (
            <div key={m.name} className="reading-guide-item">
              <dt>
                <span className="move-notation">
                  <span>{m.top}</span>
                  <span>{m.bottom}</span>
                </span>
                {m.name}
              </dt>
              <dd>{m.text}</dd>
            </div>
          ))}
        </dl>
        <p className="reading-guide-note">One deviation can span two moves, e.g. a log move and a model move of the same activity when steps happened in the wrong order.</p>
      </div>
    )
  }
  return (
    <div className="reading-guide">
      <p>Each row describes one deviation between the recorded trace and the process model as one of five patterns. A pattern can concern a single activity or a sequence of activities, written ⟨A, B⟩.</p>
      <dl className="reading-guide-list">
        {PATTERNS.map(([name, text]) => (
          <div key={name} className="reading-guide-item">
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

// Not rendered at all for the trace-only group (see App.jsx) — that's the
// experimental baseline, so there's no "Conformance checking results"
// section for it, rather than an empty one. See CLAUDE.md.
export default function ConformancePanel({ group, variant, onOpenDeviation }) {
  const [guideOpen, setGuideOpen] = useState(false)
  return (
    <div className="panel conformance-panel">
      <div className="panel-header">
        <h2>Conformance checking results</h2>
        <button
          type="button"
          className="ghost-button tooltip-right-edge"
          onClick={() => setGuideOpen((o) => !o)}
          aria-expanded={guideOpen}
          data-tooltip={
            guideOpen
              ? 'Hides the explanation again.'
              : 'You can open a short explanation of how to read these results, e.g. if you want to look up what a symbol or term means.'
          }
        >
          How to read this {guideOpen ? '▴' : '▾'}
        </button>
      </div>
      {guideOpen && <ReadingGuide group={group} />}
      {group === GROUPS.EVENT_LEVEL && <EventLevelView variant={variant} onOpenDeviation={onOpenDeviation} />}
      {group === GROUPS.PATTERN_LEVEL && <PatternLevelView variant={variant} onOpenDeviation={onOpenDeviation} />}
    </div>
  )
}
