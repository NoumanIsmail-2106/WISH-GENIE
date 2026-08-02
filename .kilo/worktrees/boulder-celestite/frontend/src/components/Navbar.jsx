import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaFacebookF, FaInstagram, FaWhatsapp, FaUser, FaSearch, FaGlobe, FaChevronDown, FaHeart } from 'react-icons/fa';
import { Home, Sparkles, Calendar, Wrench, CakeSlice, Image, Star, Phone, CalendarCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '../context/LanguageContext';
import { useWishlist } from '../context/WishlistContext';
import { searchCatalog } from '../api/contentApi';
function Navbar() {
  const navigate = useNavigate();
  const {
    language,
    changeLanguage,
    t
  } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const {
    count: wishlistCount
  } = useWishlist();
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('wishgenie_user') || 'null');
    } catch {
      return null;
    }
  })();
  const isLoggedIn = Boolean(currentUser?.isLoggedIn && localStorage.getItem('wishgenie_access_token'));
  const profilePath = currentUser?.role === 'admin' ? '/admin/profile' : '/profile';
  const handleSearch = query => {
    setSearchQuery(query);
  };
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      return undefined;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      searchCatalog({
        q: query,
        limit: 8
      }).then(response => {
        if (active) setSearchResults(response.data || []);
      }).catch(() => {
        if (active) setSearchResults([]);
      });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);
  const handleSearchSubmit = e => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchOpen(false);
      const firstResult = searchResults[0];
      setSearchQuery('');
      setSearchResults([]);
      if (firstResult?.path) navigate(firstResult.path);
      toast.success(`Searching for "${searchQuery}"`);
    }
  };
  const handleResultClick = result => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    navigate(result.path);
    toast.success(`Opening ${result.name}`);
  };
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  const handleScroll = () => {
    setScrolled(window.scrollY > 10);
  };
  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  const handleChangeLanguage = (langCode, langName) => {
    changeLanguage(langCode);
    setLanguageOpen(false);
    const message = langCode === 'UR' ? 'زبان اردو میں تبدیل کر دی گئی' : langCode === 'AR' ? 'تم تغيير اللغة إلى العربية' : `Language changed to ${langName}`;
    toast.success(message);
  };
  const navLinks = [{
    name: t.home,
    path: '/',
    icon: Home,
    key: 'home'
  }, {
    name: t.planEvent,
    path: '/plan-event',
    icon: Sparkles,
    isSpecial: true,
    key: 'planEvent'
  }, {
    name: t.events,
    path: '/events',
    icon: Calendar,
    key: 'events'
  }, {
    name: t.services,
    path: '/services',
    icon: Wrench,
    key: 'services'
  }, {
    name: t.cakeBuilder,
    path: '/cake-builder',
    icon: CakeSlice,
    key: 'cakeBuilder'
  }, {
    name: t.gallery,
    path: '/gallery',
    icon: Image,
    key: 'gallery'
  }, {
    name: t.reviews,
    path: '/reviews',
    icon: Star,
    key: 'reviews'
  }, {
    name: t.contact,
    path: '/contact',
    icon: Phone,
    key: 'contact'
  }];
  const languages = [{
    code: 'EN',
    name: 'English',
    label: 'English'
  }, {
    code: 'UR',
    name: 'Urdu',
    label: 'اردو'
  }, {
    code: 'AR',
    name: 'Arabic',
    label: 'العربية'
  }];
  const getLanguageLabel = () => {
    if (language === 'EN') return 'English';
    if (language === 'UR') return 'اردو';
    return 'العربية';
  };
  const isActive = path => location.pathname === path;
  if (isMobile) {
    return null;
  }
  return <>
      <div className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'shadow-md' : ''}`}>
        
        {}
        <div className="bg-[#2D1B3D]/90 backdrop-blur-xl border-b border-gold/20 relative z-20">
          <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex items-center justify-between h-12">
              
              <div className="flex items-center gap-3 md:gap-4">
                <div className="hidden sm:flex items-center gap-2 md:gap-3">
                  <a href="#" className="text-white/50 hover:text-gold transition-colors duration-300">
                    <FaFacebookF className="w-4 h-4" />
                  </a>
                  <a href="#" className="text-white/50 hover:text-gold transition-colors duration-300">
                    <FaInstagram className="w-4 h-4" />
                  </a>
                  <a href="#" className="text-white/50 hover:text-gold transition-colors duration-300">
                    <FaWhatsapp className="w-4 h-4" />
                  </a>
                </div>

                {}
                <div className="relative z-30">
                  <button onClick={() => setLanguageOpen(!languageOpen)} className="flex items-center gap-1 text-white/60 hover:text-gold transition-colors text-xs md:text-sm">
                    <FaGlobe className="w-3.5 h-3.5" />
                    <span>{getLanguageLabel()}</span>
                    <FaChevronDown className={`w-2.5 h-2.5 transition-transform duration-300 ${languageOpen ? 'rotate-180' : ''}`} />
                  </button>
                  
                  {languageOpen && <div className="absolute top-full left-0 mt-2 bg-[#2D1B3D] backdrop-blur-xl rounded-lg border border-gold/20 shadow-xl z-[100] min-w-[120px]">
                      {languages.map(lang => <button key={lang.code} onClick={() => handleChangeLanguage(lang.code, lang.name)} className="block w-full text-left px-4 py-2 text-white/60 hover:text-gold hover:bg-white/5 transition-colors text-sm">
                          {lang.label}
                        </button>)}
                    </div>}
                </div>
              </div>

              {}
              <div className="flex items-center justify-between h-20">
                <Link to="/" className="flex items-center justify-center">
                  <img src="/logo.1.png" alt="WishGenie" className="h-14 w-auto object-contain" />
                </Link>
              </div>

              {}
              <div className="flex items-center gap-2 md:gap-3">
                
                <Link to="/wishlist" className="relative flex items-center gap-1.5 text-white/60 hover:text-gold transition-colors">
                  <FaHeart className="w-4 h-4" />
                  {wishlistCount > 0 && <span className="absolute -top-2 -right-3 bg-maroon text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                      {wishlistCount}
                    </span>}
                  <span className="hidden md:inline text-xs">{t.wishlist}</span>
                </Link>

                {}
                {isLoggedIn ? <Link to={profilePath} className="flex items-center gap-1.5 bg-gradient-to-r from-maroon to-maroon-light text-white px-3 md:px-4 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all duration-300 hover:shadow-lg">
                    <FaUser className="w-3.5 h-3.5" />
                    <span>Profile</span>
                  </Link> : <Link to="/login" className="flex items-center gap-1.5 border-2 border-gold text-gold hover:bg-maroon hover:text-white px-3 md:px-4 py-1.5 rounded-full text-xs md:text-sm font-semibold transition-all duration-300">
                    <FaUser className="w-3.5 h-3.5" />
                    <span>{t.login}</span>
                  </Link>}
              </div>
            </div>
          </div>
        </div>

        {}
        <div className="bg-[#2D1B3D]/90 backdrop-blur-xl border-b border-gold/20 relative z-10">
          <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
            <div className="flex items-center justify-between h-12">
              
              <div className="flex items-center justify-center flex-1 gap-1 md:gap-2 lg:gap-3 overflow-x-auto scrollbar-hide">
                {navLinks.map(link => {
                const Icon = link.icon;
                return <Link key={link.key} to={link.path} className={`relative px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-all duration-300 whitespace-nowrap flex items-center gap-1.5 rounded-lg ${isActive(link.path) ? 'text-gold bg-gold/10' : 'text-white/60 hover:text-gold hover:bg-white/5'}`}>
                      <Icon className="w-4 h-4" />
                      <span className="hidden sm:inline">{link.name}</span>
                      {isActive(link.path) && <motion.div layoutId="activeNav" className="absolute bottom-0 left-2 right-2 h-0.5 bg-gold" transition={{
                    duration: 0.3
                  }} />}
                    </Link>;
              })}
              </div>

              <Link to="/booking" className={`ml-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-[0_8px_22px_rgba(199,154,61,0.16)] transition-all duration-300 md:px-4 ${isActive('/booking') ? 'border-gold bg-gold text-maroon' : 'border-gold/50 bg-gradient-to-r from-gold/20 to-white/10 text-gold hover:-translate-y-0.5 hover:border-gold hover:bg-gold/25 hover:text-white'}`}>
                <CalendarCheck className="h-4 w-4" />
                <span className="hidden lg:inline">Booking</span>
              </Link>

              <button onClick={() => setSearchOpen(true)} className="text-white/50 hover:text-gold transition-colors ml-2">
                <FaSearch className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="h-[96px]" />

      {}
      <AnimatePresence>
        {searchOpen && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-start justify-center pt-20" onClick={() => setSearchOpen(false)}>
            <motion.div initial={{
          scale: 0.95,
          y: -20
        }} animate={{
          scale: 1,
          y: 0
        }} exit={{
          scale: 0.95,
          y: -20
        }} className="w-full max-w-2xl mx-4" onClick={e => e.stopPropagation()}>
              <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-gold/30 p-4">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
                  <FaSearch className="w-5 h-5 text-gold" />
                  <input type="text" value={searchQuery} onChange={e => handleSearch(e.target.value)} placeholder={t.searchPlaceholder} className="flex-1 bg-transparent border-none outline-none text-white placeholder-white/50 text-lg" autoFocus />
                  <button type="button" onClick={() => setSearchOpen(false)} className="text-white/50 hover:text-white text-2xl">
                    ×
                  </button>
                </form>

                {searchResults.length > 0 && <div className="mt-4 pt-4 border-t border-white/10">
                    <p className="text-white/50 text-sm mb-2">Search Results:</p>
                    <div className="space-y-2">
                      {searchResults.map((result, idx) => <motion.button key={idx} initial={{
                  opacity: 0,
                  y: 10
                }} animate={{
                  opacity: 1,
                  y: 0
                }} transition={{
                  delay: idx * 0.05
                }} onClick={() => handleResultClick(result)} className="w-full text-left p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-all flex items-center gap-3">
                          {result.category === 'event' && <Calendar className="w-4 h-4 text-gold" />}
                          {result.category === 'service' && <Wrench className="w-4 h-4 text-gold" />}
                          {result.category === 'cake' && <CakeSlice className="w-4 h-4 text-gold" />}
                          {result.category === 'gallery' && <Image className="w-4 h-4 text-gold" />}
                          <div>
                            <p className="text-white text-sm">{result.name}</p>
                            <p className="text-white/40 text-xs capitalize">{result.category}</p>
                          </div>
                        </motion.button>)}
                    </div>
                  </div>}

                {searchQuery && searchResults.length === 0 && <div className="mt-4 pt-4 border-t border-white/10 text-center text-white/40 text-sm">
                    No results found for "{searchQuery}"
                  </div>}
              </div>
            </motion.div>
          </motion.div>}
      </AnimatePresence>
    </>;
}
export default Navbar;
