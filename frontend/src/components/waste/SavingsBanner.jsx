import { Banknote, CalendarRange, Zap } from 'lucide-react';
import { SavingsStat } from './SavingsStat.jsx';
import { useCountUp } from '../../hooks/useCountUp.js';
import { formatAED, formatNumber } from '../../utils/formatters.js';

export function SavingsBanner({ monthlyAED, monthlyKwh, dailyKwh, flaggedRooms, totalRooms, tariff, action }) {
  const animatedAED = useCountUp(monthlyAED, 600);

  return (
    <section className="card overflow-hidden" aria-labelledby="savings-title">
      <div className="metric-feature flex flex-wrap items-center justify-between gap-4 border-b border-line p-5 sm:px-6">
        <div>
          <h2 id="savings-title" className="text-lg font-semibold tracking-tight">Recoverable energy costs</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {flaggedRooms > 0 ? <><span className="tabular font-semibold text-ink-primary">{flaggedRooms} / {totalRooms}</span> rooms with recurring unscheduled usage</> : 'No rooms meet the waste detection threshold.'}
          </p>
        </div>
        {action}
      </div>
      <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <SavingsStat icon={Banknote} value={formatAED(animatedAED)} label="Estimated savings per month" featured />
        <SavingsStat icon={Zap} value={formatNumber(dailyKwh, 1) + ' kWh'} label="Daily wasted energy" />
        <SavingsStat icon={CalendarRange} value={formatNumber(monthlyKwh, 1) + ' kWh'} label="Projected monthly waste" />
      </div>
      <p className="border-t border-line bg-canvas px-5 py-3 text-xs leading-relaxed text-ink-secondary sm:px-6">
        Monthly savings use 30 days of estimated waste at <span className="tabular">AED {tariff.toFixed(2)}/kWh</span>. Adjust the tariff in Settings.
      </p>
    </section>
  );
}
