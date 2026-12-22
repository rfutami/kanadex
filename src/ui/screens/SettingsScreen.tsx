import type { Settings } from '../../state/settings'

interface SettingsScreenProps {
  settings: Settings
  onChange(patch: Partial<Settings>): void
}

export function SettingsScreen({ settings, onChange }: SettingsScreenProps) {
  return (
    <div className="screen">
      <h2>Ajustes</h2>
      <label className="settings-row">
        Severidad
        <select
          value={settings.severity}
          onChange={(e) => onChange({ severity: e.target.value as 'child' | 'adult' })}
        >
          <option value="adult">Adulto</option>
          <option value="child">Niño</option>
        </select>
      </label>
    </div>
  )
}
