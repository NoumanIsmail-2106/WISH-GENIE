import { Link } from 'react-router-dom';
import { FaFacebookF, FaInstagram, FaTwitter, FaWhatsapp, FaLinkedinIn, FaHeart, FaMagic, FaEnvelope, FaPhone, FaMapMarkerAlt, FaClock } from 'react-icons/fa';
function Footer() {
  const currentYear = new Date().getFullYear();
  return <footer className="bg-[#2D1B3D] text-white mt-auto">
      {}
      <div className="border-b border-gold/20 py-6 md:py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            {}
            <div className="flex items-center gap-3">
              <FaMagic className="w-6 h-6 md:w-7 md:h-7 text-gold" />
              <div>
                <h3 className="font-berkshire text-xl md:text-2xl text-gold">WishGenie</h3>
                <p className="text-gold-soft text-[10px] md:text-xs flex items-center gap-1">
                  Rub The Lamp — Plan The Events <FaMagic className="w-2.5 h-2.5" />
                </p>
              </div>
            </div>

            {}
            <div className="flex gap-2 md:gap-3">
              <a href="#" className="w-8 h-8 md:w-9 md:h-9 bg-white/10 rounded-full flex items-center justify-center hover:bg-gold hover:text-[#2D1B3D] transition-all duration-300 border border-gold/20">
                <FaFacebookF className="w-3.5 h-3.5" />
              </a>
              <a href="#" className="w-8 h-8 md:w-9 md:h-9 bg-white/10 rounded-full flex items-center justify-center hover:bg-gold hover:text-[#2D1B3D] transition-all duration-300 border border-gold/20">
                <FaInstagram className="w-3.5 h-3.5" />
              </a>
              <a href="#" className="w-8 h-8 md:w-9 md:h-9 bg-white/10 rounded-full flex items-center justify-center hover:bg-gold hover:text-[#2D1B3D] transition-all duration-300 border border-gold/20">
                <FaTwitter className="w-3.5 h-3.5" />
              </a>
              <a href="#" className="w-8 h-8 md:w-9 md:h-9 bg-white/10 rounded-full flex items-center justify-center hover:bg-gold hover:text-[#2D1B3D] transition-all duration-300 border border-gold/20">
                <FaWhatsapp className="w-3.5 h-3.5" />
              </a>
              <a href="https://www.linkedin.com/in/eshal-noor-dev" className="w-8 h-8 md:w-9 md:h-9 bg-white/10 rounded-full flex items-center justify-center hover:bg-gold hover:text-[#2D1B3D] transition-all duration-300 border border-gold/20">
                <FaLinkedinIn className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {}
      <div className="py-6 md:py-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 md:gap-8">
            
            {}
            <div>
              <h4 className="font-berkshire text-base md:text-xl text-gold mb-3 md:mb-4">About WishGenie</h4>
              <p className="text-white/60 text-[11px] md:text-sm leading-relaxed">
                Your AI-powered event planning companion. From dreamy weddings to grand corporate events.
              </p>
            </div>

            {}
            <div>
              <h4 className="font-berkshire text-base md:text-xl text-gold mb-3 md:mb-4">Explore</h4>
              <ul className="space-y-1 md:space-y-2">
                <li><Link to="/" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Home</Link></li>
                <li><Link to="/events" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Events</Link></li>
                <li><Link to="/services" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Services</Link></li>
                <li><Link to="/gallery" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Gallery</Link></li>
                <li><Link to="/reviews" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Reviews</Link></li>
              </ul>
            </div>

            {}
            <div>
              <h4 className="font-berkshire text-base md:text-xl text-gold mb-3 md:mb-4">Support</h4>
              <ul className="space-y-1 md:space-y-2">
                <li><Link to="/contact" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Contact Us</Link></li>
                <li><a href="#" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">FAQs</a></li>
                <li><a href="#" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Privacy Policy</a></li>
                <li><a href="#" className="text-white/60 hover:text-gold transition-colors text-[11px] md:text-sm">Terms & Conditions</a></li>
              </ul>
            </div>

            {}
            <div>
              <h4 className="font-berkshire text-base md:text-xl text-gold mb-3 md:mb-4">Get in Touch</h4>
              <ul className="space-y-1 md:space-y-2">
                <li className="text-white/60 text-[11px] md:text-sm flex items-center gap-2"><FaEnvelope className="w-3 h-3 text-gold" /> hello@wishgenie.com</li>
                <li className="text-white/60 text-[11px] md:text-sm flex items-center gap-2"><FaPhone className="w-3 h-3 text-gold" /> +92 300 1234567</li>
                <li className="text-white/60 text-[11px] md:text-sm flex items-center gap-2"><FaMapMarkerAlt className="w-3 h-3 text-gold" /> Karachi, Pakistan</li>
                <li className="text-white/60 text-[11px] md:text-sm flex items-center gap-2"><FaClock className="w-3 h-3 text-gold" /> 24/7 Support</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {}
      <div className="border-t border-white/10 py-4 md:py-6">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-2 text-center">
            <p className="text-white/40 text-[10px] md:text-xs">
              © {currentYear} WishGenie. All rights reserved.
            </p>
            <p className="text-white/40 text-[10px] md:text-xs flex items-center gap-1">
              Made with <FaHeart className="w-2.5 h-2.5 text-red-500 animate-pulse" /> in Pakistan
            </p>
            <div className="flex gap-3 md:gap-4">
              <a href="#" className="text-white/40 hover:text-gold text-[10px] md:text-xs transition-colors">Privacy</a>
              <a href="#" className="text-white/40 hover:text-gold text-[10px] md:text-xs transition-colors">Terms</a>
              <a href="#" className="text-white/40 hover:text-gold text-[10px] md:text-xs transition-colors">Sitemap</a>
            </div>
          </div>
        </div>
      </div>
    </footer>;
}
export default Footer;
