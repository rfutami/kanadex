import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

beforeEach(() => {
  localStorage.clear()
})

describe('App', () => {
  it('muestra la tab bar y la pantalla Pokédex por defecto', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Pokédex' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rutas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Repaso' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajustes' })).toBeInTheDocument()
  })

  it('cambia de pantalla al pulsar la tab', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(screen.getByText(/severidad/i)).toBeInTheDocument()
  })
})
