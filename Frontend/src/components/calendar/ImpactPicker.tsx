import { impactLabel, impacts, type Impact } from '../../helpers/calendar/customEvents';

// Low / Medium / High, as the same pill switch as Day / Week
export default function ImpactPicker({ value, label, onChange }: { value: Impact; label: string; onChange: (impact: Impact) => void }) {
  return (
    <div className="plan-view impact-picker" role="group" aria-label={label}>
      {impacts.map((level) => (
        <button type="button" key={level} aria-pressed={value === level} onClick={() => onChange(level)}>
          {impactLabel[level]}
        </button>
      ))}
    </div>
  );
}
