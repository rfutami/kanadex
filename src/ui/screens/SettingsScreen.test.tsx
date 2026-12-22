import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsScreen } from './SettingsScreen'
import { DEFAULT_SETTINGS } from '../../state/settings'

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
    await user.selectOptions(screen.getByLabelText('Silabario'), 'katakana')
    expect(onChange).toHaveBeenLastCalledWith({ script: 'katakana' })
    await user.selectOptions(screen.getByLabelText('Severidad'), 'child')
    expect(onChange).toHaveBeenLastCalledWith({ severity: 'child' })
  })

  it('refleja los ajustes recibidos', () => {
    render(
      <SettingsScreen
        settings={{ ...DEFAULT_SETTINGS, script: 'katakana', severity: 'child', audio: false }}
        onChange={() => {}}
      />,
    )
    expect(screen.getByLabelText('Silabario')).toHaveValue('katakana')
    expect(screen.getByLabelText('Severidad')).toHaveValue('child')
    expect(screen.getByLabelText('Audio')).not.toBeChecked()
    expect(screen.getByText(/KanjiVG/)).toBeInTheDocument()
  })
})
