import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { useState, useEffect, useRef } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { WishlistProvider } from './context/WishlistContext';
import Home from './pages/Home';
import PlanEvent from './pages/PlanEvent';
import Events from './pages/Events';
import Services from './pages/Services';
import CakeBuilder from './pages/CakeBuilder';
import Booking from './pages/Booking';
import Profile from './pages/Profile';
import Gallery from './pages/Gallery';
import Reviews from './pages/Reviews';
import Contact from './pages/Contact';
import LoginRegister from './pages/LoginRegister';
import Wishlist from './pages/Wishlist';
import AdminDashboard from './pages/AdminDashboard';
import AdminProfile from './pages/AdminProfile';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Footer from './components/Footer';
import PageTransition from './components/PageTransition';
import Loader from './components/Loader';
import BookingPrompt from './components/BookingPrompt';
import GlobalOrderSummary from './components/GlobalOrderSummary';
function AppContent() {
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(false);
  const [showBrandLoader, setShowBrandLoader] = useState(true);
  const isInitialLoad = useRef(true);
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isAdminPage = location.pathname.startsWith('/admin');
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  useEffect(() => {
    const shouldShow = isInitialLoad.current || location.pathname === '/' || isAuthPage;
    isInitialLoad.current = false;
    if (!shouldShow) {
      setShowBrandLoader(false);
      return undefined;
    }
    setShowBrandLoader(true);
    const timer = window.setTimeout(() => setShowBrandLoader(false), 3000);
    return () => window.clearTimeout(timer);
  }, [location.pathname, isAuthPage]);
  const withTransition = component => {
    return isMobile ? component : <PageTransition>{component}</PageTransition>;
  };
  return <div className="min-h-screen flex flex-col">
      <Toaster position="top-center" toastOptions={{
      duration: 3000,
      style: {
        background: '#8B2A5C',
        color: '#fff',
        borderRadius: '50px'
      }
    }} />
      {showBrandLoader && <Loader />}
      <BookingPrompt />
      {!isAuthPage && !isAdminPage && <GlobalOrderSummary />}
      
      {!isAuthPage && (!isAdminPage || location.pathname === '/admin/profile') && !isMobile && <Navbar />}
      
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={withTransition(<Home />)} />
            <Route path="/plan-event" element={withTransition(<PlanEvent />)} />
            <Route path="/events" element={withTransition(<Events />)} />
            <Route path="/wishlist" element={withTransition(<Wishlist />)} />
            <Route path="/services" element={withTransition(<Services />)} />
            <Route path="/cake-builder" element={withTransition(<CakeBuilder />)} />
            <Route path="/booking" element={withTransition(<Booking />)} />
            <Route path="/dashboard" element={withTransition(<Profile />)} />
            <Route path="/user/dashboard" element={withTransition(<Profile />)} />
            <Route path="/profile" element={withTransition(<Profile />)} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/profile" element={<AdminProfile />} />
            <Route path="/gallery" element={withTransition(<Gallery />)} />
            <Route path="/reviews" element={withTransition(<Reviews />)} />
            <Route path="/contact" element={withTransition(<Contact />)} />
            <Route path="/login" element={<LoginRegister />} />
            <Route path="/register" element={<LoginRegister />} />
          </Routes>
        </AnimatePresence>
      </main>
      
      {!isAuthPage && (!isAdminPage || location.pathname === '/admin/profile') && <Footer />}
      {!isAuthPage && (!isAdminPage || location.pathname === '/admin/profile') && isMobile && <BottomNav />}
    </div>;
}
function App() {
  return <LanguageProvider>
      <WishlistProvider><AppContent /></WishlistProvider>
    </LanguageProvider>;
}
export default App;
