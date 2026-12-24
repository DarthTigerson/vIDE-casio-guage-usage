import { useState } from 'react'
import type { UsageViewProps, UsageWindow } from '../vide'
import { getVide } from './vide'

const segments = [
  'M3 0H25L20 5H8Z', 'M26 1V22L23 25L21 22V6Z',
  'M26 49V28L23 25L21 28V44Z', 'M3 50H25L20 45H8Z',
  'M2 49V28L5 25L7 28V44Z', 'M2 1V22L5 25L7 22V6Z',
  'M5 25L8 22.5H20L23 25L20 27.5H8Z',
]
const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
const clamp = (n: number) => Math.min(100, Math.max(0, n))

function Digits({ value }: { value: string }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${32 * value.length} 50`} preserveAspectRatio="none">
      {Array.from(value, (digit, i) => (
        <g key={i} transform={`translate(${i * 32 + 4} 0) skewX(-5)`}>
          {segments.map((path, bit) => (
            <path key={bit} d={path} opacity={((masks[Number(digit)] ?? 64) & (1 << bit)) ? 1 : 0.055} />
          ))}
        </g>
      ))}
    </svg>
  )
}

function countdown(at: number | null, now: number) {
  if (at == null) return '—'
  if (at <= now) return 'NOW'
  const minutes = Math.floor((at - now) / 60000)
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return `${Math.floor(hours / 24)}D ${hours % 24}H`
  if (hours) return `${hours}H ${minutes % 60}M`
  return minutes ? `${minutes}M` : '<1M'
}

function Reading({ win, now }: { win: UsageWindow; now: number }) {
  const { elapsedPct, projectedPct, status } = getVide().usage.pace(win, now)
  const used = win.pct == null ? null : clamp(win.pct)
  const full = used === 100
  // Only display 100 when the limit is actually reached.
  const value = used == null ? '--' : full ? '100' : String(Math.min(99, Math.round(used))).padStart(2, '0')
  const forecast = used == null ? 'NO DATA'
    : full ? 'LIMIT REACHED'
    : status === 'runs-out' ? `EMPTY IN ${countdown(win.cutoffAt, now)}`
    : projectedPct != null ? `${Math.round(projectedPct)}% AT RESET`
    : status === 'ahead' ? 'AHEAD OF PACE'
    : status === 'under' ? 'UNDER PACE' : '—'
  const warning = full || status === 'runs-out'
  const rate = win.ratePerHour == null ? '' : ` · ${win.ratePerHour.toFixed(2)}%/hr`
  const reset = win.resetAt == null ? '' : ` · Resets ${new Date(win.resetAt).toLocaleString()}`

  return (
    <div className="reading" data-warning={warning} title={win.label + rate + reset}>
      <div className="meter">
        <span>{win.label}</span>
        <span className="amount">
          <Digits value={value} />
          <span className="spoken">{used == null ? 'Unavailable' : Number(value)}</span>
          {used != null && '%'}
        </span>
      </div>
      <div className="track" aria-hidden="true">
        <div className="blocks">
          {Array.from({ length: 30 }, (_, i) => {
            const start = i * 100 / 30
            const level = start < (used ?? 0) ? 'used' : start < (projectedPct ?? 0) ? 'projected' : 'empty'
            return <i key={i} className={level} />
          })}
        </div>
        {elapsedPct != null && <i className="elapsed" style={{ left: clamp(elapsedPct) + '%' }} />}
      </div>
      <div className="forecast">{forecast}</div>
      <div>RESET {countdown(win.resetAt, now)}</div>
    </div>
  )
}

export function CasioGauge({ session, week, now }: UsageViewProps) {
  const [lit, setLit] = useState(false)
  return (
    <div className="casio-face" data-lit={lit}>
      <div className="bezel">
        <button type="button" aria-label="LCD backlight" aria-pressed={lit}
          title="Toggle LCD backlight" onClick={() => setLit(!lit)}>
          <b>CASIO</b><span>vIDE • DUAL TIME</span>
        </button>
        <div className="lcd">
          <Reading win={session} now={now} />
          <Reading win={week} now={now} />
        </div>
      </div>
    </div>
  )
}
