import { motion, useReducedMotion } from 'motion/react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DEMO_MONTHLY_FLOW } from '../data/demoFinance'
import { formatCurrency } from '../lib/format'

export function CashflowChart() {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className="chart-card cashflow-card"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : 0.2 }}
    >
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">CASH FLOW</span>
          <h2>Income vs. expenses</h2>
        </div>
        <div className="chart-legend">
          <span><i className="legend-income" /> Income</span>
          <span><i className="legend-expenses" /> Expenses</span>
        </div>
      </div>
      <div className="cashflow-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={DEMO_MONTHLY_FLOW} margin={{ top: 10, right: 4, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b78ff" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#8b78ff" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#55d7e8" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#55d7e8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-subtle)', fontSize: 11 }}
              dy={9}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-subtle)', fontSize: 10 }}
              tickFormatter={(value: number) => `$${value / 1000}k`}
            />
            <Tooltip
              cursor={{ stroke: 'var(--chart-grid)', strokeDasharray: '4 4' }}
              contentStyle={{
                background: 'var(--surface-raised)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                color: 'var(--text-primary)',
                fontSize: 12,
              }}
              formatter={(value) => formatCurrency(Number(value))}
            />
            <Area
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="#9885ff"
              strokeWidth={2.5}
              fill="url(#incomeGradient)"
              fillOpacity={1}
              dot={false}
              activeDot={{ r: 4, fill: '#9885ff', strokeWidth: 0 }}
              animationDuration={reduceMotion ? 0 : 850}
            />
            <Area
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="#55d7e8"
              strokeWidth={2.5}
              fill="url(#expenseGradient)"
              fillOpacity={1}
              dot={false}
              activeDot={{ r: 4, fill: '#55d7e8', strokeWidth: 0 }}
              animationDuration={reduceMotion ? 0 : 950}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}
