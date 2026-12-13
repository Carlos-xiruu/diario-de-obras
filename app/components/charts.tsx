'use client'

import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export const chartColors = { series1: '#338ced', series2: '#e76624', grid: '#1f2d45', axis: '#95a3b8', surface: '#0f1a2c' }

const axis = { stroke: chartColors.axis, tick: { fill: chartColors.axis, fontSize: 12 }, tickLine: false, axisLine: { stroke: chartColors.grid } }
const tooltip = {
  contentStyle: { backgroundColor: '#14223a', border: '1px solid #2c3d5a', borderRadius: 8, color: '#e6ecf5', fontSize: 13 },
  labelStyle: { color: '#e6ecf5', fontWeight: 600, marginBottom: 4 },
  itemStyle: { color: '#e6ecf5' },
  cursor: { fill: 'rgba(148, 163, 184, 0.08)', stroke: chartColors.axis, strokeDasharray: '3 3' },
}

type Serie = { dataKey: string; name: string }
type Row = { [key: string]: string | number }

const formatNumber = (value: unknown) => typeof value === 'number' ? value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : String(value)

export function ChartCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="rounded-xl border border-line bg-surface p-5">
    <h2 className="text-sm font-semibold text-ink">{title}</h2>
    {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
    <div className="mt-4 h-64">{children}</div>
  </section>
}

export function SimpleBarChart({ data, xKey, serie, unit }: { data: Row[]; xKey: string; serie: Serie; unit?: string }) {
  return <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke={chartColors.grid} />
      <XAxis dataKey={xKey} {...axis} />
      <YAxis {...axis} width={48} tickFormatter={formatNumber} />
      <Tooltip {...tooltip} cursor={tooltip.cursor} formatter={(value) => [`${formatNumber(value)}${unit ? ` ${unit}` : ''}`, serie.name]} />
      <Bar dataKey={serie.dataKey} name={serie.name} fill={chartColors.series1} radius={[4, 4, 0, 0]} maxBarSize={48} />
    </BarChart>
  </ResponsiveContainer>
}

export function SimpleLineChart({ data, xKey, series, unit }: { data: Row[]; xKey: string; series: Serie[]; unit?: string }) {
  const colors = [chartColors.series1, chartColors.series2]
  return <ResponsiveContainer width="100%" height="100%">
    <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
      <CartesianGrid vertical={false} stroke={chartColors.grid} />
      <XAxis dataKey={xKey} {...axis} />
      <YAxis {...axis} width={48} tickFormatter={formatNumber} />
      <Tooltip {...tooltip} formatter={(value, name) => [`${formatNumber(value)}${unit ? ` ${unit}` : ''}`, name]} />
      {series.length > 1 && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, color: chartColors.axis, paddingTop: 8 }} />}
      {series.map((serie, index) => <Line key={serie.dataKey} type="monotone" dataKey={serie.dataKey} name={serie.name} stroke={colors[index]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: chartColors.surface, fill: colors[index] }} activeDot={{ r: 5, strokeWidth: 2, stroke: chartColors.surface }} />)}
    </LineChart>
  </ResponsiveContainer>
}

export function GroupedBarChart({ data, xKey, series, unit }: { data: Row[]; xKey: string; series: Serie[]; unit?: string }) {
  const colors = [chartColors.series1, chartColors.series2]
  return <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={2}>
      <CartesianGrid vertical={false} stroke={chartColors.grid} />
      <XAxis dataKey={xKey} {...axis} />
      <YAxis {...axis} width={48} tickFormatter={formatNumber} />
      <Tooltip {...tooltip} formatter={(value, name) => [`${formatNumber(value)}${unit ? ` ${unit}` : ''}`, name]} />
      <Legend iconType="square" wrapperStyle={{ fontSize: 12, color: chartColors.axis, paddingTop: 8 }} />
      {series.map((serie, index) => <Bar key={serie.dataKey} dataKey={serie.dataKey} name={serie.name} fill={colors[index]} radius={[4, 4, 0, 0]} maxBarSize={32} />)}
    </BarChart>
  </ResponsiveContainer>
}
