import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect } from 'react'

interface BalanceCounterProps {
  value: number
  className?: string
}

export function BalanceCounter({ value, className }: BalanceCounterProps) {
  const count = useMotionValue(0)
  const reduceMotion = useReducedMotion()
  const formattedCount = useTransform(
    count,
    (current) =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(current),
  )

  useEffect(() => {
    const controls = animate(count, value, {
      duration: reduceMotion ? 0 : 1.15,
      ease: 'easeOut',
    })
    return () => controls.stop()
  }, [count, reduceMotion, value])

  return <motion.span className={className}>{formattedCount}</motion.span>
}
