import { useId } from 'react';
import { buildingColorVar } from '../../utils/constants.js';

export function BuildingChips({ buildings, value, onChange }) {
  const groupName = useId();
  const allCodes = buildings.map((building) => building.code);
  const options = [{ id: 'all', name: 'All buildings', code: null }, ...buildings];

  return (
    <fieldset className="flex flex-wrap gap-1.5">
      <legend className="sr-only">Show building usage for</legend>
      {options.map((option) => (
        <label className="relative cursor-pointer" key={option.id} title={option.name}>
          <input
            className="peer sr-only" type="radio" name={groupName} value={option.id}
            checked={value === option.id} onChange={() => onChange(option.id)} aria-label={option.name}
          />
          <span className="chip border-control bg-surface text-ink-secondary hover:bg-elevated peer-checked:border-brand-secondary peer-checked:bg-brand-soft peer-checked:text-brand-secondary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-secondary">
            {option.code && <span className="h-2 w-2 rounded-sm" style={{ background: buildingColorVar(option.code, allCodes) }} aria-hidden="true" />}
            {option.code || option.name}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
