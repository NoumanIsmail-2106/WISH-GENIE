import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import { FaStar, FaQuoteLeft, FaArrowRight, FaRing, FaBirthdayCake, FaBriefcase, FaHeart, FaMicrophone, FaTheaterMasks, FaBuilding, FaPaintBrush, FaUtensils, FaCamera, FaHeadphones, FaMagic, FaChevronDown, FaChevronUp, FaMapMarkerAlt, FaTimes, FaGlobeAsia, FaSyncAlt, FaArrowLeft, FaClipboardList, FaRobot, FaCheckCircle, FaTools, FaMosque, FaChurch } from 'react-icons/fa';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import { getSiteContent } from '../api/contentApi';
const particles = [{
  left: '5%',
  top: '10%',
  size: '3px',
  delay: '0s',
  duration: '8s'
}, {
  left: '15%',
  top: '25%',
  size: '2px',
  delay: '1s',
  duration: '7s'
}, {
  left: '25%',
  top: '70%',
  size: '3px',
  delay: '2s',
  duration: '9s'
}, {
  left: '35%',
  top: '40%',
  size: '2px',
  delay: '0.5s',
  duration: '6s'
}, {
  left: '45%',
  top: '85%',
  size: '3px',
  delay: '1.5s',
  duration: '8s'
}, {
  left: '55%',
  top: '15%',
  size: '2px',
  delay: '2.5s',
  duration: '7s'
}, {
  left: '65%',
  top: '55%',
  size: '3px',
  delay: '0.8s',
  duration: '9s'
}, {
  left: '75%',
  top: '80%',
  size: '2px',
  delay: '1.8s',
  duration: '6s'
}, {
  left: '85%',
  top: '30%',
  size: '3px',
  delay: '3s',
  duration: '8s'
}, {
  left: '95%',
  top: '60%',
  size: '2px',
  delay: '0.3s',
  duration: '7s'
}];
const homeIconMap = {
  FaBirthdayCake,
  FaBriefcase,
  FaHeart,
  FaMicrophone,
  FaTheaterMasks,
  FaBuilding,
  FaPaintBrush,
  FaUtensils,
  FaCamera,
  FaHeadphones,
  FaClipboardList,
  FaRobot,
  FaCheckCircle,
  FaMagic,
  FaGlobeAsia,
};
const normalizeHomeIcon = item => ({
  ...item,
  icon: homeIconMap[item.icon] || FaMagic,
});
const getCountryIcon = () => FaGlobeAsia;
const CountryLocationIcon = ({
  countryCode,
  className
}) => {
  const Icon = getCountryIcon(countryCode);
  return <Icon className={className} />;
};
function Home() {
  const [expandedWedding, setExpandedWedding] = useState(false);
  const [countries, setCountries] = useState([]);
  const [regularCategories, setRegularCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [steps, setSteps] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [statsTargets, setStatsTargets] = useState({
    events: 0,
    satisfaction: 0,
    years: 0
  });
  const [homeContentLoaded, setHomeContentLoaded] = useState(false);
  const [counts, setCounts] = useState({
    events: 0,
    satisfaction: 0,
    years: 0
  });
  const statsRef = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const locationLoadedRef = useRef(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [showCities, setShowCities] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  useEffect(() => {
    let active = true;
    getSiteContent("home").then(response => {
      if (!active) return;
      const data = response.data?.data || {};
      setCountries((data.countries || []).map(normalizeHomeIcon));
      setStatsTargets(data.stats || {
        events: 0,
        satisfaction: 0,
        years: 0
      });
      setRegularCategories((data.eventCategories || []).map(normalizeHomeIcon));
      setServices((data.services || []).map(normalizeHomeIcon));
      setSteps((data.steps || []).map(normalizeHomeIcon));
      setTestimonials(data.testimonials || []);
      setHomeContentLoaded(true);
    }).catch(() => {
      if (!active) return;
      setCountries([]);
      setRegularCategories([]);
      setServices([]);
      setSteps([]);
      setTestimonials([]);
      setHomeContentLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (locationLoadedRef.current || !homeContentLoaded) return;
    locationLoadedRef.current = true;
    const saved = localStorage.getItem('wishgenie_location');
    if (saved) {
      try {
        const location = JSON.parse(saved);
        setSelectedLocation(location);
        setIsConfirmed(true);
        const country = countries.find(c => c.code === location.countryCode);
        if (country) {
          setSelectedCountry(country);
          setSelectedCity(location.city);
        }
      } catch {
        setShowLocationModal(true);
      }
    } else {
      setShowLocationModal(true);
    }
  }, [countries, homeContentLoaded]);
  const handleCountrySelect = country => {
    setSelectedCountry(country);
    setSelectedCity('');
    setShowCities(true);
    setIsConfirmed(false);
  };
  const handleCitySelect = city => {
    setSelectedCity(city);
    setIsConfirmed(true);
    const location = {
      country: selectedCountry.name,
      countryCode: selectedCountry.code,
      city: city
    };
    setSelectedLocation(location);
    localStorage.setItem('wishgenie_location', JSON.stringify(location));
    setTimeout(() => {
      setShowCities(false);
      setShowLocationModal(false);
    }, 1500);
  };
  const handleChangeLocation = () => {
    setShowLocationModal(true);
    setSelectedCountry(null);
    setSelectedCity('');
    setShowCities(false);
    setIsConfirmed(false);
  };
  const handleCloseModal = () => {
    if (selectedLocation) {
      setShowLocationModal(false);
    }
  };
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !hasAnimated) {
        setHasAnimated(true);
        const duration = 2000;
        const stepTime = 20;
        const steps = duration / stepTime;
        let eventsStep = statsTargets.events / steps;
        let satisfactionStep = statsTargets.satisfaction / steps;
        let yearsStep = statsTargets.years / steps;
        let currentEvents = 0;
        let currentSatisfaction = 0;
        let currentYears = 0;
        const interval = setInterval(() => {
          if (currentEvents < statsTargets.events) currentEvents = Math.min(currentEvents + eventsStep, statsTargets.events);
          if (currentSatisfaction < statsTargets.satisfaction) currentSatisfaction = Math.min(currentSatisfaction + satisfactionStep, statsTargets.satisfaction);
          if (currentYears < statsTargets.years) currentYears = Math.min(currentYears + yearsStep, statsTargets.years);
          setCounts({
            events: Math.floor(currentEvents),
            satisfaction: Math.floor(currentSatisfaction),
            years: Math.floor(currentYears)
          });
          if (currentEvents >= statsTargets.events && currentSatisfaction >= statsTargets.satisfaction && currentYears >= statsTargets.years) {
            clearInterval(interval);
          }
        }, stepTime);
        return () => clearInterval(interval);
      }
    }, {
      threshold: 0.3,
      triggerOnce: true
    });
    if (statsRef.current) {
      observer.observe(statsRef.current);
    }
    return () => observer.disconnect();
  }, [hasAnimated, statsTargets]);
  const fadeInUp = {
    hidden: {
      opacity: 0,
      y: 40
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        ease: [0.25, 0.1, 0.25, 1],
        type: "spring",
        stiffness: 100,
        damping: 20
      }
    }
  };
  const fadeInLeft = {
    hidden: {
      opacity: 0,
      x: -50
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.7,
        ease: [0.25, 0.1, 0.25, 1]
      }
    }
  };
  const scaleIn = {
    hidden: {
      opacity: 0,
      scale: 0.9
    },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: [0.25, 0.1, 0.25, 1],
        type: "spring",
        stiffness: 150,
        damping: 15
      }
    }
  };
  const staggerContainer = {
    hidden: {
      opacity: 0
    },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
        ease: "easeOut"
      }
    }
  };
  const cardHover = {
    whileHover: {
      y: -8,
      transition: {
        duration: 0.3,
        type: "spring",
        stiffness: 300,
        damping: 15
      }
    }
  };
  const locationDisplay = useMemo(() => {
    if (!selectedLocation) return null;
    return <div className="flex items-center gap-2 text-white/80 text-sm">
        <FaMapMarkerAlt className="text-gold" />
        <CountryLocationIcon countryCode={selectedLocation.countryCode} className="w-4 h-4 text-gold" />
        <span className="font-medium">{selectedLocation.city}</span>
        <span className="text-white/40">&bull;</span>
        <span className="text-white/60">{selectedLocation.country}</span>
      </div>;
  }, [selectedLocation]);
  return <div className="overflow-x-hidden">
      
      {}
      <AnimatePresence>
        {showLocationModal && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <motion.div initial={{
          scale: 0.9,
          y: 30
        }} animate={{
          scale: 1,
          y: 0
        }} exit={{
          scale: 0.9,
          y: 30
        }} className="bg-white/95 backdrop-blur-xl rounded-2xl p-6 md:p-8 max-w-4xl w-full border-4 border-gold/30 shadow-2xl max-h-[90vh] overflow-y-auto relative">
              {}
              {selectedLocation && <button onClick={handleCloseModal} className="absolute top-4 right-4 text-text-soft hover:text-text-dark transition-colors">
                  <FaTimes className="w-6 h-6" />
                </button>}

              <div className="text-center mb-8">
                <FaMagic className="w-9 h-9 mx-auto mb-3 text-gold" />
                <h2 className="font-berkshire text-2xl md:text-3xl text-text-dark">
                  Where will the magic happen?
                </h2>
                <p className="text-text-soft text-sm mt-2">
                  Choose your country and city to get started
                </p>
              </div>

              {}
              {!showCities && !isConfirmed && <motion.div initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
                  {countries.map((country, idx) => {
              const CountryIcon = country.icon;
              return <motion.div key={country.id} initial={{
                opacity: 0,
                scale: 0.9
              }} animate={{
                opacity: 1,
                scale: 1
              }} transition={{
                delay: idx * 0.08
              }} whileHover={{
                y: -6,
                scale: 1.02
              }} onClick={() => handleCountrySelect(country)} className="bg-white/80 backdrop-blur-sm rounded-xl p-5 text-center border-4 border-maroon/15 hover:border-gold cursor-pointer transition-all duration-300 shadow-sm hover:shadow-lg">
                        <CountryIcon className="w-9 h-9 mb-2 mx-auto text-maroon" />
                        <h3 className="font-semibold text-text-dark">{country.name}</h3>
                        <p className="text-xs text-text-soft mt-1">{country.cities.length} Cities</p>
                      </motion.div>;
            })}
                </motion.div>}

              {}
              {showCities && selectedCountry && !isConfirmed && <motion.div initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }}>
                  <div className="flex items-center gap-3 mb-6">
                    <button onClick={() => setShowCities(false)} className="text-text-soft hover:text-text-dark text-sm flex items-center gap-1">
                      <FaArrowLeft className="w-3 h-3" /> Back
                    </button>
                    <CountryLocationIcon countryCode={selectedCountry.code} className="w-6 h-6 text-gold" />
                    <h3 className="font-berkshire text-xl text-text-dark">{selectedCountry.name}</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {selectedCountry.cities.map((city, idx) => <motion.div key={city} initial={{
                opacity: 0,
                y: 20
              }} animate={{
                opacity: 1,
                y: 0
              }} transition={{
                delay: idx * 0.04
              }} whileHover={{
                y: -4,
                scale: 1.02
              }} onClick={() => handleCitySelect(city)} className="bg-white/70 backdrop-blur-sm rounded-lg p-3 text-center border-4 border-maroon/10 hover:border-gold cursor-pointer transition-all duration-300">
                        <FaMapMarkerAlt className="w-4 h-4 mx-auto text-maroon" />
                        <p className="font-medium text-text-dark text-sm">{city}</p>
                      </motion.div>)}
                  </div>
                </motion.div>}

              {}
              {isConfirmed && selectedLocation && <motion.div initial={{
            scale: 0.8,
            opacity: 0
          }} animate={{
            scale: 1,
            opacity: 1
          }} className="text-center py-6">
                  <motion.div initial={{
              scale: 0
            }} animate={{
              scale: 1
            }} transition={{
              type: "spring",
              stiffness: 300,
              damping: 15
            }} className="mb-4">
                    <CountryLocationIcon countryCode={selectedLocation.countryCode} className="w-16 h-16 mx-auto text-gold" />
                  </motion.div>
                  <motion.h3 initial={{
              opacity: 0,
              y: 10
            }} animate={{
              opacity: 1,
              y: 0
            }} transition={{
              delay: 0.2
            }} className="font-berkshire text-2xl text-text-dark">
                    {selectedLocation.city}, {selectedLocation.country}
                  </motion.h3>
                  <motion.p initial={{
              opacity: 0
            }} animate={{
              opacity: 1
            }} transition={{
              delay: 0.4
            }} className="text-text-soft text-sm mt-2">
                    "Let's create something unforgettable."
                  </motion.p>
                  <motion.button initial={{
              opacity: 0,
              scale: 0.9
            }} animate={{
              opacity: 1,
              scale: 1
            }} transition={{
              delay: 0.6
            }} whileHover={{
              scale: 1.05
            }} whileTap={{
              scale: 0.95
            }} onClick={handleCloseModal} className="mt-6 px-8 py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-bold text-lg flex items-center gap-3 mx-auto shadow-xl shadow-gold/30">
                    <FaMagic className="w-4 h-4" /> Let's Begin
                  </motion.button>
                </motion.div>}
            </motion.div>
          </motion.div>}
      </AnimatePresence>

      {}
      {selectedLocation && <motion.div initial={{
      opacity: 0,
      y: -20
    }} animate={{
      opacity: 1,
      y: 0
    }} className="bg-[#2D1B3D]/80 backdrop-blur-md border-b border-gold/20 py-2 px-4">
          <div className="container mx-auto flex flex-wrap items-center justify-between gap-2">
            {locationDisplay}
            <button onClick={handleChangeLocation} className="text-xs text-gold/70 hover:text-gold transition-colors flex items-center gap-1">
              <FaSyncAlt className="w-3 h-3" /> Change Location
            </button>
          </div>
        </motion.div>}

      {}
      <div className="pt-6" />

      {}
      <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden py-8">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {particles.map((particle, i) => <div key={i} className="absolute rounded-full bg-gold/15 animate-float" style={{
          left: particle.left,
          top: particle.top,
          width: particle.size,
          height: particle.size,
          animationDelay: particle.delay,
          animationDuration: particle.duration
        }} />)}
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            
            <motion.div initial="hidden" animate="visible" variants={fadeInLeft}>
              <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1 mb-5 border-4 border-maroon/15">
                <FaMagic className="w-3 h-3 text-gold" />
                <span className="text-xs text-gold font-medium">Premium Event Planning</span>
              </motion.div>
              
              <motion.h1 variants={fadeInUp} className="font-berkshire text-3xl md:text-4xl lg:text-5xl text-text-dark leading-tight mb-3">
                Rub The Lamp —
                <br />
                <span className="text-maroon inline-flex items-center gap-2">Plan The Events <FaMagic className="w-5 h-5 text-gold" /></span>
              </motion.h1>
              
              <motion.p variants={fadeInUp} className="text-text-soft text-sm md:text-base mb-6 max-w-lg leading-relaxed">
                From intimate gatherings to royal weddings, we craft moments that become treasured memories. Your wish is our command.
              </motion.p>
              
              <motion.div variants={fadeInUp} className="flex flex-wrap gap-3">
                <Link to="/plan-event" className="bg-gradient-to-r from-maroon to-maroon-light text-white px-5 py-2 rounded-full text-sm font-semibold flex items-center gap-2 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 animate-pulse-glow">
                  <FaMagic className="w-3 h-3" /> Start Planning <FaArrowRight className="w-3 h-3" />
                </Link>
              </motion.div>

              <motion.div ref={statsRef} variants={fadeInUp} className="flex gap-6 mt-8">
                <div>
                  <div className="text-xl md:text-2xl font-bold text-maroon">{counts.events}+</div>
                  <div className="text-xs text-text-soft">Luxury Events</div>
                </div>
                <div>
                  <div className="text-xl md:text-2xl font-bold text-maroon">{counts.satisfaction}%</div>
                  <div className="text-xs text-text-soft">Satisfaction</div>
                </div>
                <div>
                  <div className="text-xl md:text-2xl font-bold text-maroon">{counts.years}+</div>
                  <div className="text-xs text-text-soft">Years of Magic</div>
                </div>
              </motion.div>
            </motion.div>

            <motion.div variants={scaleIn} initial="hidden" animate="visible" className="flex justify-center">
              <div className="relative">
                <img src="public/images/hero.png" alt="Event Planning Hero" className="w-full max-w-sm md:max-w-md lg:max-w-lg h-auto rounded-2xl" onError={e => e.target.src = 'https://placehold.co/500x400/8B2A5C/FFFFFF?text=Event+Planning'} />
                <div className="absolute inset-0 rounded-2xl border-4 border-gold/30 pointer-events-none" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {}
      <section className="py-12 px-4 bg-white/30 backdrop-blur-sm">
        <div className="container mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} variants={fadeInUp} className="text-center mb-10">
            <div className="section-badge inline-flex items-center gap-2 text-sm"><FaTheaterMasks className="w-3 h-3" /> Events We Cover</div>
            <h2 className="text-2xl md:text-3xl font-berkshire text-text-dark mt-2 mb-2">Plan Your Perfect Event</h2>
            <p className="text-text-soft text-sm">From dreamy weddings to grand corporate events</p>
          </motion.div>

          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {}
            <motion.div variants={fadeInUp} {...cardHover} className="bg-white/85 backdrop-blur-md rounded-2xl p-5 text-center border-4 border-maroon/15 hover:border-gold-light transition-all duration-300">
              <motion.div className="w-14 h-14 bg-gradient-to-br from-pink-500 to-rose-500 rounded-full flex items-center justify-center mx-auto mb-3" whileHover={{
              scale: 1.1,
              rotate: 5
            }} transition={{
              duration: 0.3
            }}>
                <FaRing className="w-7 h-7 text-white" />
              </motion.div>
              
              <button onClick={() => setExpandedWedding(!expandedWedding)} className="flex items-center justify-center gap-1 mx-auto mb-2">
                <h3 className="font-berkshire text-lg text-text-dark">Wedding</h3>
                <motion.div animate={{
                rotate: expandedWedding ? 180 : 0
              }} transition={{
                duration: 0.3
              }}>
                  {expandedWedding ? <FaChevronUp className="w-4 h-4 text-maroon" /> : <FaChevronDown className="w-4 h-4 text-maroon" />}
                </motion.div>
              </button>
              
              {}
              <motion.div initial={false} animate={{
              height: expandedWedding ? 'auto' : 0,
              opacity: expandedWedding ? 1 : 0,
              marginTop: expandedWedding ? '0.75rem' : 0
            }} transition={{
              duration: 0.4,
              ease: [0.4, 0, 0.2, 1],
              type: "tween"
            }} className="overflow-hidden">
                <div className="pt-3 border-t border-maroon/15 space-y-2">
                  <Link to="/events?category=muslim-wedding" className="flex items-center justify-between p-2 rounded-lg hover:bg-maroon/10 transition-all duration-300">
                    <div className="flex items-center gap-2">
                      <FaMosque className="w-4 h-4 text-maroon" />
                      <span className="text-sm text-text-dark">Muslim Wedding</span>
                    </div>
                    <motion.span className="text-xs text-maroon" whileHover={{
                    x: 3
                  }} transition={{
                    duration: 0.2
                  }}><FaArrowRight className="w-3 h-3" /></motion.span>
                  </Link>
                  <Link to="/events?category=christian-wedding" className="flex items-center justify-between p-2 rounded-lg hover:bg-maroon/10 transition-all duration-300">
                    <div className="flex items-center gap-2">
                      <FaChurch className="w-4 h-4 text-maroon" />
                      <span className="text-sm text-text-dark">Christian Wedding</span>
                    </div>
                    <motion.span className="text-xs text-maroon" whileHover={{
                    x: 3
                  }} transition={{
                    duration: 0.2
                  }}><FaArrowRight className="w-3 h-3" /></motion.span>
                  </Link>
                </div>
              </motion.div>
              
              <p className="text-text-soft text-xs mt-2">250+ Events</p>
              <Link to="/events?category=wedding" className="inline-block mt-2 text-maroon hover:text-gold text-sm transition-colors duration-300">
                Plan Now →
              </Link>
            </motion.div>

            {}
            {regularCategories.map(category => {
            const Icon = category.icon;
            return <motion.div key={category.id} variants={fadeInUp} {...cardHover} className="bg-white/85 backdrop-blur-md rounded-2xl p-5 text-center border-4 border-maroon/15 hover:border-gold-light transition-all duration-300 cursor-pointer">
                  <motion.div className={`w-14 h-14 bg-gradient-to-br ${category.color} rounded-full flex items-center justify-center mx-auto mb-3`} whileHover={{
                scale: 1.1,
                rotate: 5
              }} transition={{
                duration: 0.3
              }}>
                    <Icon className="w-7 h-7 text-white" />
                  </motion.div>
                  <h3 className="font-berkshire text-lg text-text-dark mb-1">{category.name}</h3>
                  <p className="text-text-soft text-xs">{category.count}</p>
                  <Link to={category.link} className="inline-block mt-2 text-maroon hover:text-gold text-sm transition-colors duration-300">
                    Plan Now →
                  </Link>
                </motion.div>;
          })}
          </motion.div>
        </div>
      </section>

      {}
      <section className="py-12 px-4 bg-white/20">
        <div className="container mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} variants={fadeInUp} className="text-center mb-10">
            <div className="section-badge inline-flex items-center gap-2 text-sm"><FaTools className="w-3 h-3" /> What We Offer</div>
            <h2 className="text-2xl md:text-3xl font-berkshire text-text-dark">Our Premium Services</h2>
          </motion.div>

          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {services.map(service => {
            const Icon = service.icon;
            return <motion.div key={service.id} variants={fadeInUp} {...cardHover} className="bg-white/80 backdrop-blur-sm rounded-xl p-3 text-center border-4 border-maroon/10 hover:border-gold transition-all duration-300 cursor-pointer">
                  <motion.div whileHover={{
                scale: 1.1,
                rotate: 5
              }} transition={{
                duration: 0.2
              }}>
                    <Icon className="w-6 h-6 text-maroon mx-auto mb-1" />
                  </motion.div>
                  <h3 className="font-semibold text-text-dark text-xs">{service.name}</h3>
                </motion.div>;
          })}
          </motion.div>

          <motion.div initial="hidden" whileInView="visible" viewport={{
          once: true
        }} variants={fadeInUp} className="text-center mt-6">
            <Link to="/services" className="inline-flex items-center gap-2 text-maroon hover:text-gold font-semibold text-sm border-4 border-maroon/20 hover:border-gold px-5 py-1.5 rounded-full transition-all duration-300">
              <FaMagic className="w-3 h-3" /> See All Services <FaArrowRight className="w-3 h-3" />
            </Link>
          </motion.div>
        </div>
      </section>

      {}
      <section className="py-12 px-4 bg-white/30 backdrop-blur-sm">
        <div className="container mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} variants={fadeInUp} className="text-center mb-10">
            <div className="section-badge inline-flex items-center gap-2 text-sm"><FaClipboardList className="w-3 h-3" /> How It Works</div>
            <h2 className="text-2xl md:text-3xl font-berkshire text-text-dark">Three Simple Steps to Your Dream Event</h2>
          </motion.div>

          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, idx) => {
            const StepIcon = step.icon;
            return <motion.div key={idx} variants={fadeInUp} {...cardHover} className="bg-white/85 backdrop-blur-md rounded-2xl p-5 text-center border-4 border-maroon/15 relative">
                  <StepIcon className="w-9 h-9 mx-auto mb-3 text-maroon" />
                  <div className="absolute -top-2 -left-2 w-8 h-8 bg-gradient-to-br from-maroon to-maroon-light rounded-full flex items-center justify-center text-white font-bold text-xs">{step.step}</div>
                  <h3 className="font-berkshire text-lg text-text-dark mb-1">{step.title}</h3>
                  <p className="text-text-soft text-xs">{step.desc}</p>
                </motion.div>;
          })}
          </motion.div>
        </div>
      </section>

      {}
      <section className="py-12 px-4 bg-white/20">
        <div className="container mx-auto">
          <motion.div initial="hidden" whileInView="visible" viewport={{
          once: true,
          amount: 0.2
        }} variants={fadeInUp} className="text-center mb-10">
            <div className="section-badge inline-flex items-center gap-2 text-sm"><FaStar className="w-3 h-3" /> Client Love</div>
            <h2 className="text-2xl md:text-3xl font-berkshire text-text-dark">What Our Clients Say</h2>
            <p className="text-text-soft text-sm">Real stories from happy customers</p>
          </motion.div>

          <Swiper modules={[Autoplay, Pagination, Navigation]} spaceBetween={20} slidesPerView={1} breakpoints={{
          640: {
            slidesPerView: 1
          },
          768: {
            slidesPerView: 2
          },
          1024: {
            slidesPerView: 3
          }
        }} autoplay={{
          delay: 5000,
          disableOnInteraction: false
        }} pagination={{
          clickable: true
        }} className="pb-10">
            {testimonials.map(testimonial => <SwiperSlide key={testimonial.id}>
                <motion.div initial={{
              opacity: 0,
              y: 20
            }} whileInView={{
              opacity: 1,
              y: 0
            }} viewport={{
              once: true
            }} transition={{
              duration: 0.5
            }} className="bg-white/85 backdrop-blur-md rounded-2xl p-5 border-4 border-maroon/15 h-full">
                  <FaQuoteLeft className="w-6 h-6 text-gold/30 mb-3" />
                  <p className="text-text-soft text-xs mb-3 italic leading-relaxed line-clamp-4">"{testimonial.comment}"</p>
                  <div className="flex items-center gap-3 mt-3">
                    <img src={testimonial.image} alt={testimonial.name} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <h4 className="font-semibold text-text-dark text-sm">{testimonial.name}</h4>
                      <p className="text-xs text-text-soft">{testimonial.event}</p>
                      <div className="flex gap-0.5 mt-1">
                        {[...Array(testimonial.rating)].map((_, i) => <FaStar key={i} className="w-2.5 h-2.5 text-gold" />)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </SwiperSlide>)}
          </Swiper>
        </div>
      </section>

      {}
      <section className="py-12 px-4">
        <div className="container mx-auto text-center">
          <motion.div initial={{
          opacity: 0,
          y: 30
        }} whileInView={{
          opacity: 1,
          y: 0
        }} viewport={{
          once: true
        }} transition={{
          duration: 0.6,
          ease: [0.25, 0.1, 0.25, 1]
        }} className="bg-white/85 backdrop-blur-md rounded-2xl p-8 border-4 border-maroon/15">
            <h2 className="font-berkshire text-xl md:text-2xl text-text-dark mb-2">Ready to Plan Your Dream Event?</h2>
            <p className="text-text-soft text-sm mb-5 max-w-md mx-auto">Let's create something extraordinary together</p>
            <motion.div whileHover={{
            scale: 1.05
          }} whileTap={{
            scale: 0.98
          }} transition={{
            type: "spring",
            stiffness: 400,
            damping: 10
          }}>
              <Link to="/plan-event" className="bg-gradient-to-r from-maroon to-maroon-light text-white px-6 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-all duration-300">
                <FaMagic className="w-3 h-3" /> Start Your Journey <FaArrowRight />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>;
}
export default Home;
