// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion'

export function AnimatedCard({ children, className = '' }) {
  return (
    <motion.div
      className={className}
      whileHover={{ y: -4, boxShadow: '0 12px 32px rgba(10,47,94,0.12)' }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
