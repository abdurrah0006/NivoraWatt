import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { useChartColors } from '../../hooks/useChartColors.js';
import { getAxisProps, getGridProps, getLegendFormatter } from '../../utils/chartStyles.jsx';
import { formatNumber } from '../../utils/formatters.js';

function formatThousands(value) {
  return value >= 1000 ? `${formatNumber(value / 1000, 1)}k` : formatNumber(value);
}

export function WeeklyBarChart({ data, height = 300 }) {
  const colors = useChartColors();
  const rows = data.map((item) => ({ ...item, label: item.code }));
  const findName = (code) => rows.find((row) => row.label === code)?.name || code;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart accessibilityLayer data={rows} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barGap={3} barCategoryGap="18%">
          <CartesianGrid {...getGridProps(colors)} />
          <XAxis dataKey="label" {...getAxisProps(colors)} />
          <YAxis {...getAxisProps(colors)} width={52} tickFormatter={formatThousands} />
          <Tooltip
            cursor={{ fill: colors.elevated }}
            content={<ChartTooltip labelFormatter={findName} valueFormatter={(value) => `${formatNumber(value)} kWh`} />}
          />
          <Legend
            iconType="square"
            iconSize={10}
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            formatter={getLegendFormatter(colors)}
          />
          <Bar dataKey="totalKwh" name="This week" fill={colors.usage} radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false} />
          <Bar dataKey="previousKwh" name="Previous week" fill={colors.reference} radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
