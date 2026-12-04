import { motion, useReducedMotion } from 'motion/react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { BudgetAllocation } from '../types/paycheck'
import { formatCents } from '../lib/paycheckCalculations'

interface PaycheckAllocationChartProps {
  allocations: BudgetAllocation[]
  allocatedCents: number
  paycheckCents: number
}

const CATEGORY_COLORS = [
  '#8975f5',
  '#55d7e8',
  '#bb8cf0',
  '#697df2',
  '#58cdb0',
  '#ed9b7a',
  '#d5ba68',
]

export function PaycheckAllocationChart({
  allocations,
  allocatedCents,
  paycheckCents,
}: PaycheckAllocationChartProps) {
  const reduceMotion = useReducedMotion()
  const chartData = allocations
    .filter((allocation) => allocation.amountCents > 0)
    .map((allocation, index) => ({
      name: allocation.name,
      amountCents: allocation.amountCents,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length] ?? '#8975f5',
    }))

  return (
    <motion.section
      className="surface-card paycheck-chart-card"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.32 }}
    >
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">PLAN THE WHOLE PAYCHECK</span>
          <h2>Allocation mix</h2>
        </div>
        <span className="planned-label">PLANNED · NOT SPENT</span>
      </div>
      {chartData.length === 0 ? (
        <div className="allocation-chart-empty">
          <span className="allocation-empty-orbit" aria-hidden="true" />
          <p>Add allocation amounts to see your plan take shape.</p>
        </div>
      ) : (
        <div className="paycheck-chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="amountCents"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="69%"
                outerRadius="91%"
                paddingAngle={2}
                stroke="none"
                animationDuration={reduceMotion ? 0 : 700}
              >
                {chartData.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => formatCents(Number(value))}
                contentStyle={{
                  background: 'var(--surface-raised)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  color: 'var(--text-primary)',
                  fontSize: 12,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="paycheck-donut-center">
            <span>ALLOCATED</span>
            <strong>{formatCents(allocatedCents)}</strong>
            <small>of {formatCents(paycheckCents)}</small>
          </div>
        </div>
      )}
    </motion.section>
  )
}
