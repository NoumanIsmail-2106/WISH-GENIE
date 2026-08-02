import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaEnvelope, FaLock, FaUser, FaEye, FaEyeSlash, FaCheckCircle, FaChevronDown, FaMagic, FaBirthdayCake, FaBriefcase, FaRing, FaHeart, FaTheaterMasks, FaStar, FaArrowRight, FaGift } from 'react-icons/fa';
import { Sparkles, Crown, Briefcase, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { getMe, login as loginRequest, register as registerRequest } from '../api/authApi';
import { getSiteContent } from '../api/contentApi';
const floatingIcons = [{
  icon: FaRing,
  left: '10%',
  top: '15%',
  delay: '0s',
  duration: '4s'
}, {
  icon: FaBirthdayCake,
  left: '85%',
  top: '25%',
  delay: '1s',
  duration: '5s'
}, {
  icon: FaBriefcase,
  left: '20%',
  top: '70%',
  delay: '2s',
  duration: '3.5s'
}, {
  icon: FaGift,
  left: '75%',
  top: '80%',
  delay: '0.5s',
  duration: '4.5s'
}, {
  icon: FaMagic,
  left: '45%',
  top: '10%',
  delay: '1.5s',
  duration: '3s'
}, {
  icon: FaRing,
  left: '15%',
  top: '45%',
  delay: '2.5s',
  duration: '5.5s'
}, {
  icon: FaStar,
  left: '90%',
  top: '55%',
  delay: '0.8s',
  duration: '4.2s'
}, {
  icon: FaGift,
  left: '60%',
  top: '85%',
  delay: '1.8s',
  duration: '3.8s'
}, {
  icon: FaHeart,
  left: '30%',
  top: '30%',
  delay: '3s',
  duration: '4.8s'
}, {
  icon: FaMagic,
  left: '70%',
  top: '20%',
  delay: '2.2s',
  duration: '3.2s'
}, {
  icon: FaTheaterMasks,
  left: '5%',
  top: '88%',
  delay: '0.3s',
  duration: '5s'
}, {
  icon: FaStar,
  left: '50%',
  top: '50%',
  delay: '1.2s',
  duration: '4s'
}];
const authIconMap = {
  Crown,
  FaBirthdayCake,
  Briefcase,
  Sparkles,
  Users
};
const normalizeAuthOptions = options => (Array.isArray(options) ? options : []).map(option => ({
  ...option,
  icon: authIconMap[option.icon] || Sparkles
}));
function LoginRegister() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [eventType, setEventType] = useState('');
  const [eventTypeOptions, setEventTypeOptions] = useState([]);
  const [eventTypeOpen, setEventTypeOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  useEffect(() => {
    let active = true;
    getSiteContent("auth").then(response => {
      if (active) setEventTypeOptions(normalizeAuthOptions(response.data?.data?.eventTypeOptions));
    }).catch(() => {
      if (active) setEventTypeOptions([]);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const savedUser = localStorage.getItem('wishgenie_user');
    const token = localStorage.getItem('wishgenie_access_token');
    if (!savedUser || !token) return;
    let active = true;
    getMe().then(response => {
      if (!active) return;
      const authenticatedUser = {
        ...response.data,
        isLoggedIn: true
      };
      localStorage.setItem('wishgenie_user', JSON.stringify(authenticatedUser));
      setUser(authenticatedUser);
      navigate(authenticatedUser.role === 'admin' ? '/admin/dashboard' : '/profile', {
        replace: true
      });
    }).catch(() => {
      if (!active) return;
      localStorage.removeItem('wishgenie_access_token');
      localStorage.removeItem('wishgenie_refresh_token');
      localStorage.removeItem('wishgenie_user');
      setUser(null);
    });
    return () => {
      active = false;
    };
  }, [navigate]);
  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  const handleLogin = async e => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast.error('Please enter email and password');
      return;
    }
    try {
      const response = await loginRequest({
        email: formData.email,
        password: formData.password,
        remember: rememberMe
      });
      const {
        user: userData,
        accessToken,
        refreshToken
      } = response.data;
      localStorage.setItem('wishgenie_access_token', accessToken);
      localStorage.setItem('wishgenie_refresh_token', refreshToken);
      localStorage.setItem('wishgenie_user', JSON.stringify({
        ...userData,
        isLoggedIn: true
      }));
      setUser({
        ...userData,
        isLoggedIn: true
      });
      toast.success('Login successful! Redirecting to dashboard...');
      setTimeout(() => navigate(userData.role === 'admin' ? '/admin/dashboard' : '/profile', {
        replace: true
      }), 800);
    } catch (error) {
      toast.error(error.message || 'Login failed. Please check your credentials.');
    }
  };
  const handleRegister = async e => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      toast.error('Please fill all fields');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match!');
      return;
    }
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (!eventType) {
      toast.error('Please select an event type');
      return;
    }
    try {
      const response = await registerRequest({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        eventType
      });
      const {
        user: userData,
        accessToken,
        refreshToken
      } = response.data;
      localStorage.setItem('wishgenie_access_token', accessToken);
      localStorage.setItem('wishgenie_refresh_token', refreshToken);
      localStorage.setItem('wishgenie_user', JSON.stringify({
        ...userData,
        isLoggedIn: true
      }));
      setUser({
        ...userData,
        isLoggedIn: true
      });
      toast.success('Account created successfully! Redirecting to dashboard...');
      setTimeout(() => navigate(userData.role === 'admin' ? '/admin/dashboard' : '/profile', {
        replace: true
      }), 800);
    } catch (error) {
      toast.error(error.message || 'Registration failed. Please try again.');
    }
  };
  const handleLogout = () => {
    localStorage.removeItem('wishgenie_user');
    localStorage.removeItem('wishgenie_access_token');
    localStorage.removeItem('wishgenie_refresh_token');
    setUser(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
    setEventType('');
    toast.success('Logged out successfully');
  };
  const fillDemoCredentials = () => {
    setFormData({
      ...formData,
      email: 'zoha@gmail.com',
      password: 'zoha123',
      confirmPassword: 'zoha123'
    });
    toast.success('Demo credentials filled!');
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
        duration: 0.6
      }
    }
  };
  const fadeInRight = {
    hidden: {
      opacity: 0,
      x: 50
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.6
      }
    }
  };
  const fadeInUp = {
    hidden: {
      opacity: 0,
      y: 20
    },
    visible: {
      opacity: 1,
      y: 0
    }
  };
  return <div className="min-h-screen flex">
      
      {}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-dark-purple to-maroon items-center justify-center overflow-hidden">
        {}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-32 h-32 bg-gold/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-48 h-48 bg-gold/10 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-maroon/20 rounded-full blur-3xl animate-pulse delay-500" />
        </div>

        {}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {floatingIcons.map((item, i) => {
          const FloatingIcon = item.icon;
          return <div key={i} className="absolute text-gold/50 animate-float" style={{
            left: item.left,
            top: item.top,
            animationDelay: item.delay,
            animationDuration: item.duration
          }}>
                <FloatingIcon className="w-6 h-6" />
              </div>;
        })}
        </div>

        {}
        <motion.div initial="hidden" animate="visible" variants={fadeInLeft} className="relative z-10 text-center px-12">
          {}
          <div className="mb-8">
            <div className="w-40 h-40 mx-auto rounded-full bg-gradient-to-br from-gold to-gold-soft flex items-center justify-center shadow-2xl shadow-gold/30 border-4 border-white/20">
              <img src="/logo.1.png" alt="WishGenie Logo" className="w-32 h-32 object-contain rounded-full" onError={e => e.target.src = 'https://placehold.co/128x128/8B2A5C/FFFFFF?text=WishGenie'} />
            </div>
          </div>
          
          <h1 className="font-berkshire text-4xl text-gold mb-2">
            WishGenie
          </h1>
          <p className="text-gold-soft text-lg mb-2">
            Rub The Lamp —
          </p>
          <p className="text-white text-xl font-semibold inline-flex items-center justify-center gap-2">
            Plan The Events <FaMagic className="w-4 h-4 text-gold" />
          </p>
          
          {}
          <div className="flex justify-center gap-8 mt-10">
            <div>
              <div className="text-2xl font-bold text-gold">500+</div>
              <div className="text-white/60 text-sm">Events</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gold">98%</div>
              <div className="text-white/60 text-sm">Happy Clients</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gold">24/7</div>
              <div className="text-white/60 text-sm">Support</div>
            </div>
          </div>
        </motion.div>
      </div>

      {}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 bg-gradient-to-br from-purple-50 to-white">
        <motion.div initial="hidden" animate="visible" variants={fadeInRight} className="w-full max-w-md">
          {}
          <div className="lg:hidden text-center mb-8">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-gold to-gold-soft flex items-center justify-center shadow-lg mb-3">
              <img src="/logo.1.png" alt="WishGenie" className="w-16 h-16 object-contain rounded-full" />
            </div>
            <h2 className="font-berkshire text-2xl text-text-dark">WishGenie</h2>
            <p className="text-text-soft text-sm inline-flex items-center justify-center gap-1">Rub The Lamp — Plan The Events <FaMagic className="w-3 h-3 text-gold" /></p>
          </div>

          {}
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 md:p-8 shadow-[0_24px_60px_rgba(90,24,57,0.18)] border-2 border-gold/80">
            
            {}
            <div className="flex mb-8 bg-white/50 rounded-full p-1 border-2 border-maroon/15">
              <button onClick={() => setIsLogin(true)} className={`flex-1 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${isLogin ? 'bg-gradient-to-r from-maroon to-maroon-light text-white shadow-lg' : 'text-text-soft hover:text-maroon'}`}>
                Login
              </button>
              <button onClick={() => setIsLogin(false)} className={`flex-1 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${!isLogin ? 'bg-gradient-to-r from-maroon to-maroon-light text-white shadow-lg' : 'text-text-soft hover:text-maroon'}`}>
                Register
              </button>
            </div>

            {}
            {user ? <div className="text-center">
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-gold to-gold-soft flex items-center justify-center shadow-lg mb-4">
                  <FaUser className="w-9 h-9 text-maroon" />
                </div>
                <h3 className="font-berkshire text-xl text-text-dark mb-1">Welcome back!</h3>
                <p className="text-text-soft text-sm mb-2">{user.name}</p>
                <p className="text-xs text-maroon mb-4 capitalize">{user.role}</p>
                <button onClick={handleLogout} className="w-full border-2 border-maroon text-maroon py-2 rounded-full font-semibold hover:bg-maroon hover:text-white transition-all">
                  Logout
                </button>
                <button onClick={() => navigate('/dashboard')} className="w-full mt-3 bg-gradient-to-r from-maroon to-maroon-light text-white py-2 rounded-full font-semibold hover:shadow-lg transition-all inline-flex items-center justify-center gap-2">
                  Go to Dashboard <FaArrowRight className="w-3 h-3" />
                </button>
              </div> : <>
                {}
                <AnimatePresence mode="wait">
                  {isLogin ? <motion.form key="login" initial={{
                opacity: 0,
                y: 20
              }} animate={{
                opacity: 1,
                y: 0
              }} exit={{
                opacity: 0,
                y: -20
              }} transition={{
                duration: 0.3
              }} onSubmit={handleLogin} className="space-y-5">
                      <div className="relative group">
                        <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                        <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email Address" className="w-full pl-12 pr-4 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark placeholder-text-soft/70" required />
                      </div>

                      <div className="relative group">
                        <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                        <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="Password" className="w-full pl-12 pr-12 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark placeholder-text-soft/70" required />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-soft hover:text-gold">
                          {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>

                      <div className="flex justify-between items-center">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} className="w-4 h-4 accent-maroon rounded" />
                          <span className="text-sm text-text-soft">Remember Me</span>
                        </label>
                        <button type="button" className="text-sm text-maroon hover:text-gold transition-colors">
                          Forgot Password?
                        </button>
                      </div>

                      <motion.button type="submit" whileHover={{
                  scale: 1.02
                }} whileTap={{
                  scale: 0.98
                }} className="w-full bg-gradient-to-r from-maroon to-maroon-light text-white py-3 rounded-full font-semibold text-lg transition-all duration-300 shadow-lg hover:shadow-xl">
                        Continue →
                      </motion.button>
                    </motion.form> : <motion.form key="register" initial={{
                opacity: 0,
                y: 20
              }} animate={{
                opacity: 1,
                y: 0
              }} exit={{
                opacity: 0,
                y: -20
              }} transition={{
                duration: 0.3
              }} onSubmit={handleRegister} className="space-y-4">
                      <div className="relative group">
                        <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Full Name" className="w-full pl-12 pr-4 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark placeholder-text-soft/70" required />
                      </div>

                      <div className="relative group">
                        <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                        <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email Address" className="w-full pl-12 pr-4 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark placeholder-text-soft/70" required />
                      </div>

                      <div className="relative group">
                        <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                        <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="Password" className="w-full pl-12 pr-12 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark placeholder-text-soft/70" required />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-soft hover:text-gold">
                          {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>

                      <div className="relative group">
                        <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                        <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="Confirm Password" className="w-full pl-12 pr-12 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark placeholder-text-soft/70" required />
                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-soft hover:text-gold">
                          {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>

                      {}
                      <div className="relative">
                        <button type="button" onClick={() => setEventTypeOpen(!eventTypeOpen)} className="w-full flex items-center justify-between px-4 py-3 bg-white/80 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-all text-text-dark">
                          <span>{eventType ? eventTypeOptions.find(opt => opt.id === eventType)?.label : 'Select Event Type *'}</span>
                          <FaChevronDown className={`w-4 h-4 transition-transform duration-300 ${eventTypeOpen ? 'rotate-180' : ''}`} />
                        </button>
                        
                        {eventTypeOpen && <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border-2 border-gold shadow-xl z-10 overflow-hidden">
                            {eventTypeOptions.map(opt => {
                      const Icon = opt.icon;
                      return <button key={opt.id} type="button" onClick={() => {
                        setEventType(opt.id);
                        setEventTypeOpen(false);
                      }} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-maroon/10 transition-colors text-left">
                                  <Icon className="w-5 h-5 text-maroon" />
                                  <span className="text-text-dark">{opt.label}</span>
                                </button>;
                    })}
                          </div>}
                      </div>

                      <motion.button type="submit" whileHover={{
                  scale: 1.02
                }} whileTap={{
                  scale: 0.98
                }} className="w-full bg-gradient-to-r from-maroon to-maroon-light text-white py-3 rounded-full font-semibold text-lg transition-all duration-300 shadow-lg hover:shadow-xl mt-2">
                        Create Account →
                      </motion.button>
                    </motion.form>}
                </AnimatePresence>

                {}
                <button type="button" onClick={fillDemoCredentials} className="w-full mt-5 flex items-center justify-center gap-2 py-3 border-2 border-maroon rounded-full text-maroon hover:bg-maroon hover:text-white transition-all duration-300 font-semibold">
                  <FaCheckCircle className="w-4 h-4" />
                  Try Demo Credentials
                </button>
              </>}

            {}
            {!user && <div className="mt-6 p-3 bg-gold/10 rounded-xl border border-gold/30">
                <p className="text-xs text-text-soft text-center">
                  User: zoha@gmail.com / zoha123
                </p>
                <p className="text-xs text-text-soft text-center mt-1">
                  Admin: eshal@gmail.com / eshal123
                </p>
              </div>}
          </div>
        </motion.div>
      </div>
    </div>;
}
export default LoginRegister;
