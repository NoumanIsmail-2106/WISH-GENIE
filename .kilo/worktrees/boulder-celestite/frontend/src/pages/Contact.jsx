import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaUser, FaEnvelope, FaComment, FaPaperPlane, FaInstagram, FaFacebookF, FaWhatsapp, FaPhoneAlt, FaMapMarkerAlt, FaClock, FaHeadset, FaHandshake, FaLifeRing, FaRegLightbulb, FaMagic, FaSpinner, FaCheckCircle } from 'react-icons/fa';
import toast from 'react-hot-toast';
import client from '../api/client';
import { getSiteContent } from '../api/contentApi';
const contactIconMap = {
  FaHeadset,
  FaHandshake,
  FaLifeRing,
  FaRegLightbulb
};
const normalizeQueryOptions = options => (Array.isArray(options) ? options : []).map(option => ({
  ...option,
  icon: contactIconMap[option.icon] || FaHeadset
}));
function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [queryType, setQueryType] = useState('general');
  const [queryOptions, setQueryOptions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [fieldError, setFieldError] = useState("");
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    } catch {
      return null;
    }
  })();
  useEffect(() => {
    let active = true;
    getSiteContent("contact").then(response => {
      if (active) setQueryOptions(normalizeQueryOptions(response.data?.data?.queryOptions));
    }).catch(() => {
      if (active) setQueryOptions([]);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!currentUser?.isLoggedIn) return;
    setFormData(current => ({
      ...current,
      name: current.name || currentUser.name || "",
      email: current.email || currentUser.email || ""
    }));
  }, [currentUser?.isLoggedIn, currentUser?.name, currentUser?.email]);
  const handleChange = e => {
    setFieldError("");
    setSuccessMessage("");
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  const handleSubmit = async e => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFieldError("Please enter your name");
      toast.error('Please enter your name');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setFieldError("Please enter a valid email address");
      toast.error('Please enter a valid email address');
      return;
    }
    if (!formData.message.trim()) {
      setFieldError("Please enter your message");
      toast.error('Please enter your message');
      return;
    }
    if (formData.message.length < 20) {
      setFieldError("Message must be at least 20 characters");
      toast.error('Message must be at least 20 characters');
      return;
    }
    setIsSubmitting(true);
    try {
      await client.post('/contact', {
        ...formData,
        queryType
      });
      toast.success("Thank you! We'll get back to you within 24 hours.");
      setSuccessMessage("Message sent successfully. Replies from WishGenie Admin will appear in Profile > Dashboard > My Messages.");
      setFormData({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        subject: '',
        message: ''
      });
      setQueryType('general');
    } catch (error) {
      toast.error(error.message || 'We could not send your message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };
  const getPlaceholder = () => {
    const option = queryOptions.find(opt => opt.id === queryType);
    return option?.placeholder || 'Write your message here...';
  };
  const activeQueryLabel = queryOptions.find(o => o.id === queryType)?.label || 'General Query';
  return <div className="pt-32 pb-16 min-h-screen">
      <div className="container mx-auto px-4">
        
        <div className="text-center mb-10">
          <div className="section-badge inline-flex items-center gap-2"><FaPhoneAlt className="w-4 h-4" /> Get in Touch</div>
          <h1 className="section-title">Contact Us</h1>
          <p className="section-subtitle">Have a question? We'd love to hear from you</p>
        </div>

        <motion.div initial={{
        opacity: 0,
        y: 18
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.45
      }} className="grid lg:grid-cols-3 gap-8">
          
          {}
          <div className="lg:col-span-2">
            <div className="glass-card p-6 md:p-8">
              <div className="flex items-center gap-2 mb-6">
                <FaMagic className="w-6 h-6 text-gold" />
                <h2 className="font-berkshire text-2xl text-text-dark">Send us a Message</h2>
              </div>

              <div className="mb-8">
                <label className="block text-text-dark font-semibold mb-3">What do you need?</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {queryOptions.map(option => {
                  const Icon = option.icon;
                  const isActive = queryType === option.id;
                  return <motion.button type="button" key={option.id} onClick={() => {
                    setQueryType(option.id);
                    setSuccessMessage("");
                  }} whileHover={{
                    y: -3
                  }} whileTap={{
                    scale: 0.98
                  }} className={`min-h-[92px] p-3 rounded-xl text-center transition-all duration-300 border-2 ${isActive ? 'border-gold bg-[linear-gradient(135deg,rgba(139,42,92,.92),rgba(199,154,61,.35))] text-white shadow-[0_12px_26px_rgba(139,42,92,.18)] ring-2 ring-gold/25' : 'bg-white/55 text-text-dark border-maroon/15 hover:border-gold hover:bg-gold/10 hover:shadow-md'}`}>
                        <span className={`mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full ${isActive ? 'bg-white/15 text-gold' : 'bg-maroon/10 text-maroon'}`}><Icon className="w-5 h-5" /></span>
                        <span className="block text-xs font-semibold leading-tight">{option.label}</span>
                      </motion.button>;
                })}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="relative group">
                  <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                  <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Full Name *" className="w-full pl-12 pr-4 py-3 bg-white/65 border-2 border-maroon/20 rounded-xl focus:border-gold focus:bg-white focus:outline-none focus:shadow-[0_0_0_4px_rgba(212,175,55,.14)] transition-all duration-300 text-text-dark placeholder-text-soft/70" required />
                </div>

                <div className="relative group">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email Address *" className="w-full pl-12 pr-4 py-3 bg-white/65 border-2 border-maroon/20 rounded-xl focus:border-gold focus:bg-white focus:outline-none focus:shadow-[0_0_0_4px_rgba(212,175,55,.14)] transition-all duration-300 text-text-dark placeholder-text-soft/70" required />
                </div>

                <div className="relative group">
                  <FaComment className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft group-focus-within:text-gold transition-colors z-10" />
                  <input type="text" name="subject" value={formData.subject} onChange={handleChange} placeholder={`${activeQueryLabel} - ${new Date().getFullYear()}`} className="w-full pl-12 pr-4 py-3 bg-white/65 border-2 border-maroon/20 rounded-xl focus:border-gold focus:bg-white focus:outline-none focus:shadow-[0_0_0_4px_rgba(212,175,55,.14)] transition-all duration-300 text-text-dark placeholder-text-soft/70" />
                </div>

                <div className="relative group">
                  <textarea name="message" value={formData.message} onChange={handleChange} placeholder={getPlaceholder()} rows="5" className="w-full p-4 bg-white/65 border-2 border-maroon/20 rounded-xl focus:border-gold focus:bg-white focus:outline-none focus:shadow-[0_0_0_4px_rgba(212,175,55,.14)] transition-all duration-300 text-text-dark placeholder-text-soft/70 resize-none" required />
                  <div className="flex justify-end mt-1">
                    <span className={`text-xs ${formData.message.length >= 20 ? 'text-green-600' : 'text-text-soft'}`}>
                      {formData.message.length}/20+ characters
                    </span>
                  </div>
                </div>
                {fieldError && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{fieldError}</p>}
                {successMessage && <motion.p initial={{
                opacity: 0,
                y: 8
              }} animate={{
                opacity: 1,
                y: 0
              }} className="flex items-start gap-2 rounded-xl border border-gold/45 bg-gold/10 px-4 py-3 text-sm text-maroon"><FaCheckCircle className="mt-0.5 shrink-0 text-gold" />{successMessage}</motion.p>}

                <motion.button type="submit" disabled={isSubmitting} whileHover={{
                scale: 1.02
              }} whileTap={{
                scale: 0.98
              }} className={`w-full py-3 rounded-full font-semibold flex items-center justify-center gap-2 transition-all duration-300 ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-maroon to-maroon-light text-white hover:shadow-lg'}`}>
                  {isSubmitting ? <><FaSpinner className="animate-spin" /> Sending...</> : <>Send Message <FaPaperPlane /></>}
                </motion.button>
              </form>
            </div>
          </div>

          {}
          <div className="space-y-6">
            
            <div className="glass-card p-6">
              <div className="flex items-center gap-2 mb-6">
                <FaMagic className="w-5 h-5 text-gold" />
                <h2 className="font-berkshire text-xl text-text-dark">Contact Info</h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-3 bg-white/40 rounded-xl border border-maroon/10 hover:border-gold transition-all">
                  <div className="w-10 h-10 bg-maroon/10 rounded-full flex items-center justify-center">
                    <FaEnvelope className="w-5 h-5 text-maroon" />
                  </div>
                  <div>
                    <p className="text-xs text-text-soft">Email</p>
                    <a href="mailto:support@wishgenie.com" className="text-text-dark font-medium hover:text-gold transition-colors">support@wishgenie.com</a>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-3 bg-white/40 rounded-xl border border-maroon/10 hover:border-gold transition-all">
                  <div className="w-10 h-10 bg-maroon/10 rounded-full flex items-center justify-center">
                    <FaPhoneAlt className="w-5 h-5 text-maroon" />
                  </div>
                  <div>
                    <p className="text-xs text-text-soft">Phone / WhatsApp</p>
                    <a href="tel:+923001234567" className="text-text-dark font-medium hover:text-gold transition-colors">+92 300 1234567</a>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-3 bg-white/40 rounded-xl border border-maroon/10 hover:border-gold transition-all">
                  <div className="w-10 h-10 bg-maroon/10 rounded-full flex items-center justify-center">
                    <FaMapMarkerAlt className="w-5 h-5 text-maroon" />
                  </div>
                  <div>
                    <p className="text-xs text-text-soft">Address</p>
                    <p className="text-text-dark font-medium">DHA Phase 8, Karachi, Pakistan</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-3 bg-white/40 rounded-xl border border-maroon/10 hover:border-gold transition-all">
                  <div className="w-10 h-10 bg-maroon/10 rounded-full flex items-center justify-center">
                    <FaClock className="w-5 h-5 text-maroon" />
                  </div>
                  <div>
                    <p className="text-xs text-text-soft">Working Hours</p>
                    <p className="text-text-dark font-medium">Mon - Sat: 10:00 AM - 7:00 PM</p>
                  </div>
                </div>
              </div>
            </div>

            {}
            <div className="glass-card p-6">
              <h2 className="font-berkshire text-xl text-text-dark mb-4">Follow Us</h2>
              <div className="flex gap-4">
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-gradient-to-br from-pink-500 to-orange-500 rounded-full flex items-center justify-center text-white hover:scale-110 transition-all duration-300 shadow-lg">
                  <FaInstagram className="w-5 h-5" />
                </a>
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-[#1877F2] rounded-full flex items-center justify-center text-white hover:scale-110 transition-all duration-300 shadow-lg">
                  <FaFacebookF className="w-5 h-5" />
                </a>
                <a href="https://wa.me/923001234567" target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-[#25D366] rounded-full flex items-center justify-center text-white hover:scale-110 transition-all duration-300 shadow-lg">
                  <FaWhatsapp className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>

        {}
        <div className="mt-8">
          <div className="glass-card p-2 overflow-hidden rounded-3xl border-4 border-maroon/20">
            <div className="relative rounded-2xl overflow-hidden h-[300px] md:h-[350px]">
              <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d28958.76435469384!2d67.070131!3d24.860735!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3eb33e78f8a2f4b1%3A0x7a8e2e7c8f1a2e3f!2sDHA%20Phase%208%2C%20Karachi%2C%20Pakistan!5e0!3m2!1sen!2s!4v1700000000000!5m2!1sen!2s" width="100%" height="100%" style={{
              border: 0
            }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="WishGenie Office Location" className="grayscale-[0.2] hover:grayscale-0 transition-all duration-500" />
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-maroon/5 via-transparent to-gold/5 rounded-2xl" />
            </div>
          </div>
          <p className="text-center text-text-soft text-sm mt-3 flex items-center justify-center gap-2">
            <FaMapMarkerAlt className="text-gold" /> Our office is located in the heart of DHA Phase 8, Karachi — visit us for a consultation!
          </p>
        </div>
      </div>
    </div>;
}
export default Contact;
