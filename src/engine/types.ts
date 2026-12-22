export interface Point {
  x: number
  y: number
}

export type Stroke = Point[]

export interface KanaStroke {
  number: number
  points: Point[]
}

export interface KanaData {
  id: string
  script: 'hiragana' | 'katakana'
  strokes: KanaStroke[]
}

export interface StrokeResult {
  index: number
  matchedRef: number
  orderOk: boolean
  shape: number
  direction: number
  position: number
  overall: number
}

export type KanaErrorType = 'stroke-count' | 'broken-stroke' | 'order' | 'direction' | 'shape'

export interface KanaError {
  type: KanaErrorType
  message: string
}

export interface KanaResult {
  score: number
  strokeResults: StrokeResult[]
  errors: KanaError[]
}
