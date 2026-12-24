import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { DEFAULT_SETTINGS } from '../state/settings'

beforeEach(() => {
  localStorage.clear()
})

describe('App', () => {
  it('muestra la tab bar y la pantalla Pokédex por defecto', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Pokédex' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rutas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Prueba' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Repaso' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajustes' })).toBeInTheDocument()
  })

  it('cambia de pantalla al pulsar la tab', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(screen.getByText(/severidad/i)).toBeInTheDocument()
  })

  it('carga los ajustes guardados', async () => {
    const user = userEvent.setup()
    localStorage.setItem('settings', JSON.stringify({ ...DEFAULT_SETTINGS, severity: 'child' }))
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ajustes' }))
    await waitFor(() => {
      expect(screen.getByLabelText('Severidad')).toHaveValue('child')
    })
  })

  it('persiste el cambio de severidad', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ajustes' }))
    await user.selectOptions(screen.getByLabelText('Severidad'), 'child')
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('settings') ?? '{}').severity).toBe('child')
    })
  })
})
