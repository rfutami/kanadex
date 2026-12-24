import { describe, it, expect, beforeEach, beforeAll, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LessonScreen } from './LessonScreen'
import { DEFAULT_SETTINGS } from '../../state/settings'
import { getKana } from '../../data/kana-data'
import { byId } from '../../data/pokemon'
import { loadPokedex, loadProgress, saveProgress } from '../../state/db'
import type { KanaProgress } from '../../state/progress'

const RECT = {
  left: 0, top: 0, width: 300, height: 300, right: 300, bottom: 300, x: 0, y: 0,
  toJSON: () => ({}),
} as DOMRect

function getCanvas(): HTMLCanvasElement {
  const canvas = screen.getByRole('img', { name: /lienzo/i }) as HTMLCanvasElement
  canvas.getBoundingClientRect = () => RECT
  return canvas
}

function drawStroke(canvas: HTMLElement, points: { x: number; y: number }[]) {
  const [first, ...rest] = points
  fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'touch', clientX: first.x * 300, clientY: first.y * 300 })
  for (const p of rest) {
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'touch', clientX: p.x * 300, clientY: p.y * 300 })
  }
  const last = points[points.length - 1]
  fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'touch', clientX: last.x * 300, clientY: last.y * 300 })
}

function drawRefStroke(canvas: HTMLElement, kanaId: string, index: number) {
  const kana = getKana(kanaId)!
  drawStroke(canvas, kana.strokes[index].points)
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

beforeAll(() => {
  const ctx = {
    setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
    stroke: vi.fn(), fillText: vi.fn(),
  }
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext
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

  it('en guiado valida trazo a trazo hasta habilitar Completar', async () => {
    const user = userEvent.setup()
    const kana = getKana('い')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    const canvas = getCanvas()
    drawRefStroke(canvas, 'い', 0)
    expect(await screen.findByText('Trazo 1 correcto — sigue con el 2')).toBeInTheDocument()
    drawRefStroke(canvas, 'い', 1)
    expect(await screen.findByText('¡Todos los trazos hechos!')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Completar' }))
    expect(await screen.findByText(/\/100/)).toBeInTheDocument()
  })

  it('en guiado descarta un trazo fallido y el reintento se evalúa contra el mismo trazo', async () => {
    const kana = getKana('い')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    const canvas = getCanvas()
    drawStroke(canvas, [{ x: 0.05, y: 0.05 }, { x: 0.1, y: 0.1 }])
    expect(await screen.findByText(/Trazo 1: repasa/)).toBeInTheDocument()
    expect(screen.queryByText(/Trazo 2/)).not.toBeInTheDocument()
    drawRefStroke(canvas, 'い', 0)
    expect(await screen.findByText('Trazo 1 correcto — sigue con el 2')).toBeInTheDocument()
  })

  it('Deshacer hasta cero limpia mensaje y feedback', async () => {
    const user = userEvent.setup()
    const kana = getKana('い')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    const canvas = getCanvas()
    drawRefStroke(canvas, 'い', 0)
    expect(await screen.findByText(/correcto/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.queryByText(/correcto/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Completar' })).not.toBeInTheDocument()
  })

  it('en libre evalúa, persiste el intento y se queda en la lección tras Continuar', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const kana = getKana('い')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={onClose} onCaught={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    drawRefStroke(canvas, 'い', 0)
    drawRefStroke(canvas, 'い', 1)
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    expect(await screen.findByText(/\/100/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText(/Intento válido 1\/3/)).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.queryByText(/\/100/)).not.toBeInTheDocument()
    const progress = await loadProgress()
    expect(progress['い']?.freeAttempts).toBe(1)
  })

  it('en libre una nota baja no cuenta el intento ni cierra la lección', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const kana = getKana('い')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={onClose} onCaught={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    drawStroke(canvas, [{ x: 0.05, y: 0.05 }, { x: 0.1, y: 0.1 }])
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText(/Nota mínima: 80/)).toBeInTheDocument()
    const progress = await loadProgress()
    expect(progress['い']?.freeAttempts ?? 0).toBe(0)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('practica el nombre completo por kana y avanza al siguiente hasta cerrar', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onCaught = vi.fn()
    const saved = (kanaId: string): KanaProgress => ({
      kanaId, status: 'learning', bestScore: 90, freeAttempts: 2, guidedAttempts: 0, lastPracticed: 1,
    })
    await saveProgress({ 'ひ': saved('ひ'), 'か': saved('か') })
    const hira = getKana('ひ')!
    const ka = getKana('か')!
    render(
      <LessonScreen
        target={{ kana: hira, pokemon: byId(25)!, kanaQueue: [hira, ka], practiceName: true }}
        settings={DEFAULT_SETTINGS}
        onClose={onClose}
        onCaught={onCaught}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    hira.strokes.forEach((_, i) => drawRefStroke(canvas, 'ひ', i))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText('¡ひ dominado! Siguiente: か')).toBeInTheDocument()
    expect(screen.getByText('か', { selector: '.lesson-kana-char' })).toBeInTheDocument()
    expect(screen.getByText('Practicar nombre de ピカチュウ')).toBeInTheDocument()
    ka.strokes.forEach((_, i) => drawRefStroke(canvas, 'か', i))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(onCaught).not.toHaveBeenCalled()
  })

  it('en práctica de nombre un kana ya dominado no avanza con nota baja', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    await saveProgress({
      'ひ': { kanaId: 'ひ', status: 'mastered', bestScore: 95, freeAttempts: 3, guidedAttempts: 0, lastPracticed: 1 },
      'か': { kanaId: 'か', status: 'learning', bestScore: 90, freeAttempts: 2, guidedAttempts: 0, lastPracticed: 1 },
    })
    const kana = getKana('ひ')!
    render(
      <LessonScreen
        target={{ kana, pokemon: byId(25)!, kanaQueue: [kana, getKana('か')!], practiceName: true }}
        settings={DEFAULT_SETTINGS}
        onClose={onClose}
        onCaught={() => {}}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    drawStroke(canvas, [{ x: 0.05, y: 0.05 }, { x: 0.1, y: 0.1 }])
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText(/Nota mínima: 80/)).toBeInTheDocument()
    expect(screen.queryByText(/Siguiente/)).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('en una ruta avanza automáticamente al siguiente kana del grupo y actualiza el Pokémon objetivo', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const saved = (kanaId: string): KanaProgress => ({
      kanaId, status: 'learning', bestScore: 90, freeAttempts: 2, guidedAttempts: 0, lastPracticed: 1,
    })
    await saveProgress({ 'ア': saved('ア'), 'イ': saved('イ') })
    const a = getKana('ア')!
    const i = getKana('イ')!
    render(
      <LessonScreen
        target={{ kana: a, kanaQueue: [a, i], kanaGroup: [a, i] }}
        settings={DEFAULT_SETTINGS}
        onClose={onClose}
        onCaught={() => {}}
      />,
    )
    expect(screen.getByText('Misión: capturar スピアー')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    a.strokes.forEach((_, idx) => drawRefStroke(canvas, 'ア', idx))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText('¡ア dominado! Siguiente: イ')).toBeInTheDocument()
    expect(screen.getByText('イ', { selector: '.lesson-kana-char' })).toBeInTheDocument()
    expect(screen.getByText('Misión: capturar ライチュウ')).toBeInTheDocument()
    expect(screen.getByText('Kana 2/2')).toBeInTheDocument()
    i.strokes.forEach((_, idx) => drawRefStroke(canvas, 'イ', idx))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText('Prueba de la ruta')).toBeInTheDocument()
    expect(screen.getByText('Pregunta 1/30')).toBeInTheDocument()
    expect(['a', 'i']).toContain(document.querySelector('.quiz-romaji')?.textContent ?? '')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('en el último kana de una ruta con captura, primero va a la prueba y luego celebra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onCaught = vi.fn()
    const kana = getKana('ト')!
    await saveProgress({
      'ト': { kanaId: 'ト', status: 'learning', bestScore: 90, freeAttempts: 2, guidedAttempts: 0, lastPracticed: 1 },
    })
    render(
      <LessonScreen
        target={{ kana, kanaQueue: [kana], kanaGroup: [kana] }}
        settings={DEFAULT_SETTINGS}
        onClose={onClose}
        onCaught={onCaught}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    kana.strokes.forEach((_, i) => drawRefStroke(canvas, 'ト', i))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    expect(await screen.findByText('Prueba de la ruta')).toBeInTheDocument()
    expect(onCaught).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '← Salir' }))
    await waitFor(() => expect(onCaught).toHaveBeenCalled())
    const caught = onCaught.mock.calls[0][0] as { id: number }[]
    expect(caught.map((p) => p.id)).toContain(84)
    expect(onClose).toHaveBeenCalled()
  })

  it('al dominar el kana captura el Pokémon pendiente y lo notifica', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onCaught = vi.fn()
    const kana = getKana('ト')!
    const pokemon = byId(84)!
    const saved: KanaProgress = {
      kanaId: 'ト', status: 'learning', bestScore: 90, freeAttempts: 2, guidedAttempts: 0, lastPracticed: 1,
    }
    await saveProgress({ 'ト': saved })
    render(<LessonScreen target={{ kana, pokemon }} settings={DEFAULT_SETTINGS} onClose={onClose} onCaught={onCaught} />)
    await user.click(screen.getByRole('button', { name: 'Libre' }))
    const canvas = getCanvas()
    drawRefStroke(canvas, 'ト', 0)
    drawRefStroke(canvas, 'ト', 1)
    await user.click(screen.getByRole('button', { name: 'Terminar' }))
    await user.click(await screen.findByRole('button', { name: 'Continuar →' }))
    await waitFor(() => expect(onCaught).toHaveBeenCalled())
    const caughtList = onCaught.mock.calls[0][0] as { id: number }[]
    expect(caughtList.map((p) => p.id)).toContain(84)
    await waitFor(async () => {
      const pokedex = await loadPokedex()
      expect(pokedex['84']).toBeDefined()
    })
    expect(onClose).toHaveBeenCalled()
  })

  it('oculta el romaji del kana según el ajuste', async () => {
    const kana = getKana('あ')!
    const view = render(
      <LessonScreen target={{ kana }} settings={{ ...DEFAULT_SETTINGS, romaji: false }} onClose={() => {}} onCaught={() => {}} />,
    )
    expect(await screen.findByText('Voz japonesa no disponible')).toBeInTheDocument()
    expect(view.container.querySelector('.lesson-kana-romaji')).toBeNull()
    view.unmount()
    const view2 = render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    expect(await screen.findByText('Voz japonesa no disponible')).toBeInTheDocument()
    expect(view2.container.querySelector('.lesson-kana-romaji')?.textContent).toBe('a')
  })

  it('muestra el botón de audio si hay voz japonesa y el audio está activo', async () => {
    const user = userEvent.setup()
    const speakMock = vi.fn()
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [{ lang: 'ja-JP', name: 'ja' }],
      speak: speakMock,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; text: string; constructor(t: string) { this.text = t } })
    const kana = getKana('あ')!
    render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    const btn = await screen.findByRole('button', { name: 'Escuchar pronunciación' })
    await user.click(btn)
    expect(speakMock).toHaveBeenCalledOnce()
  })

  it('avisa si no hay voz japonesa y oculta el audio si el ajuste está desactivado', async () => {
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [{ lang: 'en-US', name: 'en' }],
      speak: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; text: string; constructor(t: string) { this.text = t } })
    const kana = getKana('あ')!
    const view = render(<LessonScreen target={{ kana }} settings={DEFAULT_SETTINGS} onClose={() => {}} onCaught={() => {}} />)
    expect(await screen.findByText('Voz japonesa no disponible')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Escuchar pronunciación' })).not.toBeInTheDocument()
    view.unmount()
    render(<LessonScreen target={{ kana }} settings={{ ...DEFAULT_SETTINGS, audio: false }} onClose={() => {}} onCaught={() => {}} />)
    expect(screen.queryByText('Voz japonesa no disponible')).not.toBeInTheDocument()
  })
})
