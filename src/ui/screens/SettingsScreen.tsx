import { useState } from 'react'
import { resetProgress } from '../../state/db'
import type { Settings } from '../../state/settings'

interface SettingsScreenProps {
  settings: Settings
  onChange(patch: Partial<Settings>): void
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(v: boolean): void }) {
  return (
    <label className="settings-row">
      {label}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

export function SettingsScreen({ settings, onChange }: SettingsScreenProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [resetDone, setResetDone] = useState(false)

  const handleReset = async () => {
    if (busy) return
    setBusy(true)
    try {
      await resetProgress()
      setConfirming(false)
      setResetDone(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <h2 className="screen-title title-ajustes">Ajustes</h2>
      <label className="settings-row">
        Silabario
        <select
          value={settings.script}
          onChange={(e) => onChange({ script: e.target.value as 'hiragana' | 'katakana' })}
        >
          <option value="hiragana">Hiragana</option>
          <option value="katakana">Katakana</option>
        </select>
      </label>
      <Toggle label="Romaji japonés" checked={settings.romaji} onChange={(v) => onChange({ romaji: v })} />
      <Toggle label="Orden de trazos" checked={settings.strokeOrder} onChange={(v) => onChange({ strokeOrder: v })} />
      <Toggle label="Audio" checked={settings.audio} onChange={(v) => onChange({ audio: v })} />
      <label className="settings-row">
        Severidad
        <select
          value={settings.severity}
          onChange={(e) => onChange({ severity: e.target.value as 'child' | 'adult' })}
        >
          <option value="adult">Adulto (estricta)</option>
          <option value="child">Niño (más permisiva)</option>
        </select>
      </label>
      <p className="pokedex-sub">El nombre occidental del Pokémon permanece siempre visible.</p>
      <p className="pokedex-sub">
        Créditos: trazos de KanjiVG (CC BY-SA 3.0, kanjivg.tagaini.net) · sprites de PokéAPI
      </p>
      <div className="settings-danger">
        {confirming ? (
          <>
            <p className="pokedex-sub">
              ¿Seguro? Se borrarán los kana dominados y los Pokémon capturados. Los ajustes se conservan.
            </p>
            <div className="btn-group">
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void handleReset()}>
                Sí, borrar todo
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </div>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-danger" onClick={() => { setResetDone(false); setConfirming(true) }}>
              Borrar progreso
            </button>
            {resetDone && <p className="pokedex-sub">Progreso borrado. Puedes empezar de nuevo desde Rutas.</p>}
          </>
        )}
      </div>
    </div>
  )
}
