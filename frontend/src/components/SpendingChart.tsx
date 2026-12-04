import { motion, useReducedMotion } from 'motion/react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '../lib/format'

export interface SpendingSegment {
  name: string
  value: number
  color: string
}

interface SpendingChartProps {
  segments: SpendingSegment[]
  total: number
}

export function SpendingChart({ segments, total }: SpendingChartProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className="chart-card spending-card"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.27 }}
    >
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">SPENDING MIX</span>
          <h2>Where it goes</h2>
        </div>
        <span className="chart-period">THIS MONTH</span>
      </div>
      <div className="spending-content">
        <div className="donut-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={segments}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="69%"
                outerRadius="92%"
                paddingAngle={3}
                stroke="none"
                animationDuration={reduceMotion ? 0 : 850}
              >
                {segments.map((segment) => (
                  <Cell key={segment.name} fill={segment.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'var(--surface-raised)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  color: 'var(--text-primary)',
                  fontSize: 12,
                }}
                formatter={(value) => formatCurrency(Number(value))}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center">
            <span>TOTAL SPENT</span>
            <strong>{formatCurrency(total, true)}</strong>
          </div>
        </div>
        <div className="spending-legend">
          {segments.map((segment) => (
            <div className="spending-legend-row" key={segment.name}>
              <span><i style={{ backgroundColor: segment.color }} />{segment.name}</span>
              <strong>{formatCurrency(segment.value, true)}</strong>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
