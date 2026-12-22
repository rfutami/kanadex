import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RutasScreen } from './RutasScreen'
import { DEFAULT_SETTINGS } from '../../state/settings'

beforeEach(() => {
  localStorage.clear()
})

describe('RutasScreen', () => {
  it('muestra las 10 rutas con la primera activa y sus recompensas', async () => {
    render(<RutasScreen settings={DEFAULT_SETTINGS} onPractice={() => {}} />)
    expect(await screen.findByText('Ruta 1 — あ い う え お')).toBeInTheDocument()
    expect(screen.getByText('En curso')).toBeInTheDocument()
    expect(screen.getAllByText(/フシギソウ/).length).toBeGreaterThan(0)
  })
})
