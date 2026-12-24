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
    </div>
  )
}
