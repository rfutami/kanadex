import { describe, it, expect, beforeEach, beforeAll, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LessonScreen } from './LessonScreen'
import { DEFAULT_SETTINGS } from '../../state/settings'
import { getKana } from '../../data/kana-data'
import { byId } from '../../data/pokemon'

beforeAll(() => {
  const ctx = {
    setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
    stroke: vi.fn(), fillText: vi.fn(),
  }
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext
})

beforeEach(() => {
  localStorage.clear()
})

describe('LessonScreen', () => {
  it('muestra el kana objetivo y avisa si se termina sin trazos', async () => {
    const user = userEvent.setup()
    const kana = getKana('あ')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    expect(screen.getByText('あ')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    expect(await screen.findByText(/dibuja al menos un trazo/i)).toBeInTheDocument()
  })

  it('muestra el pokemon objetivo con sus nombres', async () => {
    const kana = getKana('ヒ')!
    const pokemon = byId(25)!
    render(<LessonScreen target={{ kana, pokemon }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    expect(await screen.findByText('ピカチュウ')).toBeInTheDocument()
    expect(screen.getByText(/Pikachu/)).toBeInTheDocument()
  })
})
