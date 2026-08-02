import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Sparkles, Calendar, Wrench, User, Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
function BottomNav() {
  const location = useLocation();
  const {
    language,
    changeLanguage,
    t
  } = useLanguage();
  const [isMobile, setIsMobile] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('wishgenie_user') || 'null');
    } catch {
      return null;
    }
  })();
  const profilePath = currentUser?.isLoggedIn && localStorage.getItem('wishgenie_access_token') ? currentUser.role === 'admin' ? '/admin/profile' : '/profile' : '/login';
  const labels = [t.home, t.planEvent, t.events, t.services, t.dashboard];
  const Menus = [{
    name: labels[0],
    icon: Home,
    path: "/"
  }, {
    name: labels[1],
    icon: Sparkles,
    path: "/plan-event"
  }, {
    name: labels[2],
    icon: Calendar,
    path: "/events"
  }, {
    name: labels[3],
    icon: Wrench,
    path: "/services"
  }, {
    name: labels[4],
    icon: User,
    path: profilePath
  }];
  let activeIndex = Menus.findIndex(item => item.path === location.pathname);
  if (activeIndex === -1) activeIndex = 0;
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  if (!isMobile) return null;
  return <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="absolute bottom-full right-4 mb-2">
        <AnimatePresence>{languageOpen && <motion.div initial={{
          opacity: 0,
          y: 8,
          scale: .95
        }} animate={{
          opacity: 1,
          y: 0,
          scale: 1
        }} exit={{
          opacity: 0,
          y: 8,
          scale: .95
        }} className="mb-2 overflow-hidden rounded-xl border border-gold/35 bg-[#24152f]/95 p-1 shadow-xl backdrop-blur-xl"><button onClick={() => {
            changeLanguage('EN');
            setLanguageOpen(false);
          }} className="block w-full rounded-lg px-4 py-2 text-left text-xs text-white hover:bg-white/10">English</button><button onClick={() => {
            changeLanguage('UR');
            setLanguageOpen(false);
          }} className="block w-full rounded-lg px-4 py-2 text-left text-xs text-white hover:bg-white/10">Urdu</button><button onClick={() => {
            changeLanguage('AR');
            setLanguageOpen(false);
          }} className="block w-full rounded-lg px-4 py-2 text-left text-xs text-white hover:bg-white/10">Arabic</button></motion.div>}</AnimatePresence>
        <button type="button" onClick={() => setLanguageOpen(open => !open)} aria-label="Change language" className="flex h-10 items-center gap-2 rounded-full border border-gold/50 bg-[#24152f] px-3 text-xs font-semibold text-gold shadow-lg"><Languages className="h-4 w-4" />{language}</button>
      </div>
      <div className="bg-[#1A0F2A]/95 backdrop-blur-xl px-4 pt-2 pb-3 rounded-t-2xl border-t border-gold/20 shadow-lg">
        <div className="flex justify-around items-center gap-2">
          {Menus.map((item, i) => {
          const isActive = activeIndex === i;
          const Icon = item.icon;
          return <motion.div key={i} initial={false} animate={{
            width: isActive ? 110 : 50,
            scale: isActive ? 1.02 : 1
          }} transition={{
            type: "spring",
            stiffness: 400,
            damping: 25,
            mass: 0.8
          }} className="relative">
                <Link to={item.path} className="flex items-center justify-center py-2 px-2 rounded-full relative overflow-hidden">
                  <motion.div className="absolute inset-0 rounded-full bg-gradient-to-r from-maroon/40 to-maroon/20" initial={false} animate={{
                opacity: isActive ? 1 : 0.2,
                scale: isActive ? 1 : 0.9
              }} transition={{
                duration: 0.3
              }} />
                  
                  {isActive && <motion.div className="absolute -inset-1 rounded-full bg-gold/20 blur-md" initial={{
                opacity: 0
              }} animate={{
                opacity: 0.5
              }} transition={{
                duration: 0.3
              }} />}
                  
                  <div className="flex items-center gap-2 relative z-10">
                    <motion.div animate={{
                  scale: isActive ? 1.15 : 1,
                  y: isActive ? -4 : 0
                }} transition={{
                  type: "spring",
                  stiffness: 500,
                  damping: 20
                }}>
                      <Icon className={`w-5 h-5 ${isActive ? 'text-gold' : 'text-white/60'}`} />
                    </motion.div>
                    
                    <AnimatePresence>
                      {isActive && <motion.span className="text-sm font-medium text-gold whitespace-nowrap" initial={{
                    opacity: 0,
                    x: -10,
                    width: 0
                  }} animate={{
                    opacity: 1,
                    x: 0,
                    width: "auto"
                  }} exit={{
                    opacity: 0,
                    x: -10,
                    width: 0
                  }} transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25
                  }}>
                          {item.name}
                        </motion.span>}
                    </AnimatePresence>
                  </div>
                </Link>
                
                {isActive && <motion.div className="absolute -bottom-1 left-1/2 w-1.5 h-1.5 bg-gold rounded-full" initial={{
              scale: 0
            }} animate={{
              scale: 1
            }} transition={{
              type: "spring",
              stiffness: 600,
              damping: 15
            }} style={{
              x: "-50%"
            }} />}
              </motion.div>;
        })}
        </div>
        
        {}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>;
}
export default BottomNav;
