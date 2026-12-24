import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { UsageWindow, VideRendererApi } from '../../vide'
import { CasioGauge } from '../CasioGauge'
import { activate, deactivate } from '../index'

const session: UsageWindow = {
  label: 'Session', pct: 35, resetAt: 170 * 60000,
  ratePerHour: 16, cutoffAt: null, windowHours: 5,
}
const week = { ...session, label: 'Week', pct: 24, resetAt: 90 * 3600000, windowHours: 168 }
const dispose = vi.fn()
const registerView = vi.fn(() => ({ dispose }))
const pace = vi.fn((win: UsageWindow) => ({
  elapsedPct: win.resetAt == null ? null : 43,
  projectedPct: win.ratePerHour == null ? null : 81,
  status: win.cutoffAt ? 'runs-out' : 'under',
}))
beforeEach(() => {
  vi.clearAllMocks()
  activate({ usage: { registerView, pace } } as unknown as VideRendererApi)
})
afterEach(() => { cleanup(); deactivate() })

it('registers and disposes the view exactly once', () => {
  expect(registerView).toHaveBeenCalledWith({ title: 'Casio Gauge', component: CasioGauge })
  deactivate()
  deactivate()
  expect(dispose).toHaveBeenCalledTimes(1)
})

it('uses host pace, elapsed time and both countdowns', () => {
  const { container } = render(<CasioGauge session={session} week={week} now={0} />)
  expect(pace).toHaveBeenCalledWith(week, 0)
  expect(screen.getByText('RESET 2H 50M')).toBeTruthy()
  expect(screen.getByText('RESET 3D 18H')).toBeTruthy()
  const reading = container.querySelector('.reading')!
  expect(reading.querySelectorAll('.used')).toHaveLength(11)
  expect(reading.querySelectorAll('.projected')).toHaveLength(14)
  expect(reading.querySelector<HTMLElement>('.elapsed')?.style.left).toBe('43%')
})

it('keeps the light on across clock updates and switches it off', () => {
  const { rerender } = render(<CasioGauge session={session} week={week} now={0} />)
  const button = screen.getByRole('button', { name: 'LCD backlight' })
  fireEvent.click(button)
  rerender(<CasioGauge session={session} week={week} now={60000} />)
  expect(screen.getByText('RESET 2H 49M')).toBeTruthy()
  expect(button.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(button)
  expect(button.getAttribute('aria-pressed')).toBe('false')
})

it('distinguishes projected exhaustion from a reached limit', () => {
  render(<CasioGauge session={{ ...session, pct: 99.9, cutoffAt: 720000 }}
    week={{ ...week, pct: 100 }} now={0} />)
  for (const text of ['99', '100', 'EMPTY IN 12M', 'LIMIT REACHED']) {
    expect(screen.getByText(text)).toBeTruthy()
  }
})

it('distinguishes missing data from zero usage', () => {
  render(<CasioGauge session={{ ...session, pct: null, resetAt: null, ratePerHour: null }}
    week={{ ...week, pct: 0, resetAt: 0 }} now={1} />)
  for (const text of ['NO DATA', 'RESET —', '0', 'RESET NOW']) {
    expect(screen.getByText(text)).toBeTruthy()
  }
})
