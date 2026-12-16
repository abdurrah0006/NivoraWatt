import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { useChartColors } from '../../hooks/useChartColors.js';
import { buildingColorVar } from '../../utils/constants.js';
import { getAxisLabel, getAxisProps, getGridProps, getLegendFormatter } from '../../utils/chartStyles.jsx';
import { formatHour, formatNumber } from '../../utils/formatters.js';

// Helpers
function getVisibleBuildings(buildings, selected) {
  if (selected === 'all') return buildings;
  return buildings.filter((building) => building.id === selected);
}

export function BuildingUsageChart({ data, buildings, selected = 'all', height = 300, showLegend = true }) {
  const colors = useChartColors();
  const gradientId = useId();
  const visibleBuildings = getVisibleBuildings(buildings, selected);
  const singleBuilding = visibleBuildings.length === 1 ? visibleBuildings[0] : null;
  const allCodes = buildings.map((building) => building.code);
  const limit = singleBuilding?.thresholdKwhPerHour || 0;

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart accessibilityLayer data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={colors.usage} stopOpacity={0.24} />
              <stop offset="100%" stopColor={colors.usage} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid {...getGridProps(colors)} />
          <XAxis dataKey="timestamp" tickFormatter={formatHour} minTickGap={28} {...getAxisProps(colors)} />
          <YAxis
            {...getAxisProps(colors)}
            width={52}
            tickFormatter={(value) => formatNumber(value)}
            domain={[0, (max) => Math.ceil(Math.max(max, limit) * 1.1)]}
            label={getAxisLabel(colors, 'kWh')}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: colors.textMuted, strokeDasharray: '3 3' }} />
          {showLegend && visibleBuildings.length > 1 && (
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} formatter={getLegendFormatter(colors)} />
          )}
          {singleBuilding && (
            <ReferenceLine
              y={singleBuilding.thresholdKwhPerHour}
              stroke={colors.reference}
              strokeDasharray="6 4"
              label={{ value: `Limit ${formatNumber(singleBuilding.thresholdKwhPerHour, 1)} kWh/h`, position: 'insideTopRight', fill: colors.referenceText, fontSize: 11 }}
            />
          )}
          {visibleBuildings.map((building) => (
            <Area
              key={building.id}
              type="monotone"
              dataKey={building.id}
              name={building.name}
              stroke={singleBuilding ? colors.usage : buildingColorVar(building.code, allCodes)}
              strokeWidth={2}
              strokeLinecap="round"
              fill={singleBuilding ? `url(#${gradientId})` : 'none'}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: colors.surface }}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
