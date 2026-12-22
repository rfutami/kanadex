import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CaptureOverlay } from './CaptureOverlay'
import { byId } from '../../data/pokemon'
import { DEFAULT_SETTINGS } from '../../state/settings'

describe('CaptureOverlay', () => {
  it('muestra la celebración y navega a Pokédex', async () => {
    const user = userEvent.setup()
    const onNext = vi.fn()
    const onClose = vi.fn()
    render(<CaptureOverlay pokemon={byId(25)!} count={2} settings={DEFAULT_SETTINGS} onNext={onNext} onClose={onClose} />)
    expect(screen.getByText(/ピカチュウ capturado/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /siguiente captura/i }))
    expect(onNext).toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /ver pokédex/i }))
    expect(onClose).toHaveBeenCalled()
  })

  it('es un diálogo accesible con nombres, sin Siguiente si solo hay una captura, y Escape cierra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<CaptureOverlay pokemon={byId(25)!} count={1} settings={DEFAULT_SETTINGS} onNext={() => {}} onClose={onClose} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('pikachuu · Pikachu')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /siguiente captura/i })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('con varias capturas indica cuántas hay', () => {
    render(<CaptureOverlay pokemon={byId(1)!} count={3} settings={DEFAULT_SETTINGS} onNext={() => {}} onClose={() => {}} />)
    expect(screen.getByText('3 Pokémon nuevos')).toBeInTheDocument()
  })

  it('enfoca la acción principal al montar (Siguiente si hay cola, Ver Pokédex si es la última)', () => {
    const view = render(<CaptureOverlay pokemon={byId(25)!} count={2} settings={DEFAULT_SETTINGS} onNext={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('button', { name: /siguiente captura/i })).toHaveFocus()
    view.unmount()
    render(<CaptureOverlay pokemon={byId(25)!} count={1} settings={DEFAULT_SETTINGS} onNext={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('button', { name: /ver pokédex/i })).toHaveFocus()
  })

  it('oculta el romaji si el ajuste está desactivado', () => {
    render(<CaptureOverlay pokemon={byId(25)!} count={1} settings={{ ...DEFAULT_SETTINGS, romaji: false }} onNext={() => {}} onClose={() => {}} />)
    expect(screen.queryByText('pikachuu · Pikachu')).not.toBeInTheDocument()
    expect(screen.getByText('Pikachu')).toBeInTheDocument()
  })
})
