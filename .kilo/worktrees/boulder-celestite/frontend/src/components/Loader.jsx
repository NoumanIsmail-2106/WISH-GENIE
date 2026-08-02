import { motion } from 'framer-motion';
import { FaMagic } from 'react-icons/fa';
function Loader() {
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#2D1B3D] via-maroon to-[#2D1B3D]">
      <div className="text-center">
        
        {}
        <motion.div initial={{
        scale: 0,
        rotate: -180,
        opacity: 0
      }} animate={{
        scale: 1,
        rotate: 0,
        opacity: 1
      }} transition={{
        duration: 0.8,
        type: "spring",
        stiffness: 150,
        damping: 20
      }} className="mb-6">
          <div className="w-28 h-28 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-gold to-gold-soft flex items-center justify-center shadow-2xl shadow-gold/30 mx-auto">
            <img src="/logo.1.png" alt="WishGenie" className="w-20 h-20 md:w-24 md:h-24 object-contain rounded-full" />
          </div>
        </motion.div>

        {}
        <motion.h1 initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        delay: 0.4,
        duration: 0.6
      }} className="font-berkshire text-3xl md:text-4xl text-white mb-2">
          WishGenie
        </motion.h1>

        {}
        <motion.p initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} transition={{
        delay: 0.6,
        duration: 0.6
      }} className="text-gold text-sm md:text-base font-medium">
          <span className="inline-flex items-center gap-2">
            Rub The Lamp — Plan The Events <FaMagic className="w-3 h-3" />
          </span>
        </motion.p>

        {}
        <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} transition={{
        delay: 0.8
      }} className="flex justify-center gap-3 mt-8">
          {[0, 1, 2].map(dot => <motion.div key={dot} animate={{
          y: [0, -15, 0],
          opacity: [0.3, 1, 0.3],
          scale: [1, 1.3, 1]
        }} transition={{
          duration: 1.5,
          repeat: Infinity,
          delay: dot * 0.4,
          ease: "easeInOut"
        }} className="w-3 h-3 bg-gold rounded-full shadow-lg shadow-gold/50" />)}
        </motion.div>

        {}
        <motion.div initial={{
        scale: 0.8,
        opacity: 0
      }} animate={{
        scale: 1,
        opacity: 1
      }} transition={{
        delay: 0.5
      }} className="mt-8">
          <svg className="w-14 h-14 mx-auto" viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="20" fill="none" stroke="rgba(212, 175, 55, 0.15)" strokeWidth="3" />
            <motion.circle cx="25" cy="25" r="20" fill="none" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" initial={{
            pathLength: 0,
            rotate: 0
          }} animate={{
            pathLength: 1,
            rotate: 360
          }} transition={{
            duration: 3.5,
            repeat: Infinity,
            ease: "linear"
          }} style={{
            strokeDasharray: 125.6,
            transformOrigin: "center"
          }} />
          </svg>
        </motion.div>

        {}
        <motion.p initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} transition={{
        delay: 1,
        duration: 0.6
      }} className="text-white/60 text-xs mt-4">
          Loading your magical experience...
        </motion.p>
      </div>
    </div>;
}
export default Loader;
