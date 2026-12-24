import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsScreen } from './SettingsScreen'
import { DEFAULT_SETTINGS } from '../../state/settings'
import { loadPokedex, loadProgress, loadSettings, savePokedex, saveProgress, saveSettings } from '../../state/db'

beforeEach(() => {
  localStorage.clear()
})

describe('SettingsScreen', () => {
  it('emite los cambios de cada control', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SettingsScreen settings={DEFAULT_SETTINGS} onChange={onChange} />)
    await user.click(screen.getByLabelText('Romaji japonés'))
    expect(onChange).toHaveBeenLastCalledWith({ romaji: false })
    await user.click(screen.getByLabelText('Orden de trazos'))
    expect(onChange).toHaveBeenLastCalledWith({ strokeOrder: false })
    await user.click(screen.getByLabelText('Audio'))
    expect(onChange).toHaveBeenLastCalledWith({ audio: false })
    await user.selectOptions(screen.getByLabelText('Silabario'), 'hiragana')
    expect(onChange).toHaveBeenLastCalledWith({ script: 'hiragana' })
    await user.selectOptions(screen.getByLabelText('Severidad'), 'child')
    expect(onChange).toHaveBeenLastCalledWith({ severity: 'child' })
  })

  it('refleja los ajustes recibidos', () => {
    render(
      <SettingsScreen
        settings={{ ...DEFAULT_SETTINGS, script: 'hiragana', severity: 'child', audio: false }}
        onChange={() => {}}
      />,
    )
    expect(screen.getByLabelText('Silabario')).toHaveValue('hiragana')
    expect(screen.getByLabelText('Severidad')).toHaveValue('child')
    expect(screen.getByLabelText('Audio')).not.toBeChecked()
    expect(screen.getByText(/KanjiVG/)).toBeInTheDocument()
  })

  it('borra el progreso tras confirmar y conserva los ajustes', async () => {
    const user = userEvent.setup()
    await saveProgress({
      'ア': { kanaId: 'ア', status: 'mastered', bestScore: 90, freeAttempts: 3, guidedAttempts: 0, lastPracticed: 1 },
    })
    await savePokedex({ '25': 123 })
    await saveSettings({ ...DEFAULT_SETTINGS, severity: 'child' })
    render(<SettingsScreen settings={DEFAULT_SETTINGS} onChange={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Sí, borrar todo' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Borrar progreso' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(await loadProgress()).not.toEqual({})

    await user.click(screen.getByRole('button', { name: 'Borrar progreso' }))
    await user.click(screen.getByRole('button', { name: 'Sí, borrar todo' }))
    await waitFor(async () => {
      expect(await loadProgress()).toEqual({})
      expect(await loadPokedex()).toEqual({})
    })
    expect(await loadSettings()).toMatchObject({ severity: 'child' })
    expect(await screen.findByText(/Progreso borrado/)).toBeInTheDocument()
  })
})
