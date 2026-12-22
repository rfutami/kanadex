import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

describe('smoke', () => {
  it('renderiza un componente', () => {
    render(<div>KanaDex</div>)
    expect(screen.getByText('KanaDex')).toBeInTheDocument()
  })
})
