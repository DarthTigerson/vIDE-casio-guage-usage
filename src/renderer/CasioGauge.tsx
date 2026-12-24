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
          {/* Wordmark geometry from https://commons.wikimedia.org/wiki/File:Casio_logo.svg */}
          <svg viewBox="0 0 298 56.4" width="58" height="11" fill="currentColor" aria-hidden="true">
            <path transform="translate(210 -414.59367)" d="M43.3,456c-2.5-0.6-3.1-1.9-3.4-4.3c-0.6-4-0.6-14,0-18.3c0.3-2.2,1.6-3.4,3.4-4 c2.2-0.6,22-0.9,24.2,0c1.9,0.6,2.5,1.9,2.8,3.7c0.9,4,0.9,14.3,0,18.3c-0.3,1.9-0.9,2.8-2.8,3.7C65.7,456.6,46.1,456.6,43.3,456 L43.3,456z M74,415.6c-5.9-1.2-28.6-1.6-37.6,0c-6.8,1.2-12.1,6.2-13.7,12.4c-1.2,7.1-1.2,23,0,29.5c1.2,5.9,6.2,11.2,13.7,12.4 c7.8,1.6,30.7,1.2,37.9-0.3c8.4-1.9,11.8-8.1,12.7-12.1c1.2-6.2,1.2-22,0-29.5C85.5,421.5,79.9,416.9,74,415.6L74,415.6z M-3.9,416 h17.1v53.7H-3.9V416z M-31.2,449.2c2.8,0.6,3.4,2.8,3.4,4.7c0,1.9-0.3,4-3.4,4.3c-3.4,0.6-14.9,0.6-19.2,0c-1.9-0.3-4-0.3-4.7-3.7 v-0.9h-17.1c0,0.3,0,1.2,0.3,2.5c0.6,7.1,3.4,12.1,11.5,13.7c6.5,1.2,31,1.6,38.5,0c8.7-1.9,10.9-9.6,10.9-16.5 c0-7.8-2.8-13-9.6-15.2c-1.9-0.6-6.2-0.9-8.1-0.9c-1.6,0-19.9-0.6-23.9-1.2c-2.5-0.3-3.1-1.9-3.1-4c0-2.2,0.3-3.7,3.4-4.3 c3.7-0.6,18.3-0.6,19.9,0c1.9,0.6,2.5,1.9,2.5,3.4v1.2h17.1c0-1.2-0.3-2.2-0.3-3.1c-0.9-8.4-5.6-13-14-13.7 c-8.4-0.9-27.6-0.6-33.5,0.3c-5.6,1.2-11.2,4.7-11.2,16.1c0,9.3,4.3,14,11.8,15.5c2.2,0.3,8.4,0.6,9.3,0.6 C-48.6,448.2-32.4,448.9-31.2,449.2L-31.2,449.2z M-98.6,448.9h-18.9l8.1-21.4h2.8L-98.6,448.9z M-94.8,460l3.7,9.6h18.3l-23-54 h-24.8l-22.7,54h18.3l3.7-9.9L-94.8,460C-94.8,460-94.8,460-94.8,460z M-192.3,452c0.3,3.1,1.9,3.7,3.4,4c2.5,0.6,20.2,0.6,23.3,0 c2.2-0.3,3.7-1.9,4-3.7c0-0.9,0.3-2.5,0.3-3.1h17.7c0,1.2,0,4.3-0.3,7.1c-0.9,6.5-4.7,11.8-12.7,13.7c-5.6,1.2-32.6,1.2-38.8,0 c-6.5-1.6-12.1-5.6-13.7-12.4c-1.2-6.2-1.2-22.4,0-29.2c0.9-5,5.6-10.9,13.3-12.4c7.1-1.2,32.3-1.6,39.1,0c9,2.2,11.8,10.2,12.1,13 c0.3,3.1,0.3,5.3,0.3,6.5h-17.7c0-1.2,0.3-4.7-2.8-5.6c-1.9-0.6-19.2-0.6-23.6-0.3c-2.2,0.3-3.4,1.2-3.7,3.4 C-192.9,437.4-192.9,447.9-192.3,452L-192.3,452z" />
          </svg>
          <span>vIDE • DUAL TIME</span>
        </button>
        <div className="lcd">
          <Reading win={session} now={now} />
          <Reading win={week} now={now} />
        </div>
      </div>
    </div>
  )
}
