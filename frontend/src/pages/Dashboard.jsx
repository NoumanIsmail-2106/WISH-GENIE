/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaCalendarAlt, FaMapMarkerAlt, FaEye, FaTrash, FaStar, FaStarHalfAlt, FaRegStar, FaRedo, FaHeart, FaBookmark, FaDownload, FaReceipt, FaUser, FaLock, FaBell, FaExclamationTriangle, FaSave, FaEnvelope, FaReply, FaThumbsUp } from 'react-icons/fa';
import { GiCakeSlice } from 'react-icons/gi';
import toast from 'react-hot-toast';
import { listReviews } from '../api/catalogApi';
import client from '../api/client';

function Dashboard() {
  const navigate = useNavigate();
  const currentUser = (() => {
    try { return JSON.parse(localStorage.getItem('wishgenie_user') || 'null'); }
    catch { return null; }
  })();
  const currentUserId = currentUser?._id;
  const isLoggedIn = Boolean(currentUser?.isLoggedIn && localStorage.getItem('wishgenie_access_token'));

  const [activeTab, setActiveTab] = useState('upcoming');
  const [notificationEnabled, setNotificationEnabled] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userData, setUserData] = useState({ name: 'Sarah Khan', email: 'sarah@example.com' });
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [upcomingEvents, setUpcomingEvents] = useState([{ id: 1, name: 'Royal Garden Wedding', date: 'June 15, 2026', status: 'Confirmed', location: 'Lahore, Pakistan', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=200' }, { id: 2, name: 'Birthday Celebration', date: 'July 20, 2026', status: 'Pending', location: 'Karachi, Pakistan', image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=200' }]);
  const [pastEvents] = useState([{ id: 3, name: 'Engagement Ceremony', date: 'March 10, 2026', reviewed: false, image: 'https://images.unsplash.com/photo-1537633552985-df8429e5808b?w=200' }, { id: 4, name: 'Corporate Summit', date: 'February 5, 2026', reviewed: true, image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=200' }]);
  const [cakeDesigns, setCakeDesigns] = useState([{ id: 1, name: 'Elegant White Wedding Cake', description: '3-tier white cake with floral details', image: 'https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=200', price: 15000 }, { id: 2, name: 'Chocolate Birthday Cake', description: '2-tier chocolate cake with sprinkles', image: 'https://images.unsplash.com/photo-1578985545062-69928b1b9588?w=200', price: 8000 }]);
  const [savedServices, setSavedServices] = useState([{ id: 1, name: 'Grand Palace Venue', category: 'Venue', price: 150000, liked: true, image: 'https://images.unsplash.com/photo-1464366400600-7168b4b6d560?w=200' }, { id: 2, name: 'Floral Fantasy Decor', category: 'Decor', price: 50000, liked: true, image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=200' }, { id: 3, name: 'Gourmet Feast Catering', category: 'Catering', price: 2500, liked: false, image: 'https://images.unsplash.com/photo-1555244162-803834f70033?w=200' }]);
  const [bookingHistory] = useState([{ id: 'WB-2026-001', eventType: 'Wedding', date: 'June 15, 2026', totalAmount: 425000, status: 'Confirmed' }, { id: 'WB-2026-002', eventType: 'Birthday', date: 'July 20, 2026', totalAmount: 125000, status: 'Pending' }, { id: 'WB-2025-003', eventType: 'Engagement', date: 'March 10, 2026', totalAmount: 280000, status: 'Completed' }]);

  const [userReviews, setUserReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState('');
  const [userMessages, setUserMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');

  const fetchUserReviews = useCallback(async () => {
    if (!isLoggedIn) return;
    setReviewsLoading(true);
    setReviewsError('');
    try {
      const { data } = await listReviews();
      const all = data || [];
      const mine = currentUserId
        ? all.filter(r => String(r.user?._id) === String(currentUserId))
        : [];
      setUserReviews(mine);
    } catch {
      setReviewsError('Could not load your reviews.');
    } finally {
      setReviewsLoading(false);
    }
  }, [isLoggedIn, currentUserId]);

  const fetchUserMessages = useCallback(async () => {
    if (!isLoggedIn) return;
    setMessagesLoading(true);
    setMessagesError('');
    try {
      const { data } = await client.get('/contact/my');
      setUserMessages(data || []);
    } catch {
      setMessagesError('Could not load your messages.');
    } finally {
      setMessagesLoading(false);
    }
  }, [isLoggedIn]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'my-reviews' || tabId === 'my-messages') {
      if (tabId === 'my-reviews') fetchUserReviews();
      if (tabId === 'my-messages') fetchUserMessages();
    }
  };

  const tabs = [
    { id: 'upcoming', label: 'Upcoming Events', icon: FaCalendarAlt },
    { id: 'past', label: 'Past Events', icon: FaCalendarAlt },
    { id: 'cakes', label: 'My Cake Designs', icon: GiCakeSlice },
    { id: 'services', label: 'Saved Services', icon: FaHeart },
    { id: 'bookings', label: 'Booking History', icon: FaBookmark },
    { id: 'my-reviews', label: 'My Reviews', icon: FaStar },
    { id: 'my-messages', label: 'My Messages', icon: FaEnvelope },
    { id: 'settings', label: 'Account Settings', icon: FaUser }
  ];

  const getStatusBadge = status => {
    switch (status) {
      case 'Confirmed': case 'published': case 'approved': case 'read': case 'replied': case 'completed': case 'available': return 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 font-semibold';
      case 'Pending': case 'draft': case 'pending': case 'new': case 'limited': return 'bg-amber-500/15 border border-amber-500/30 text-amber-800 font-semibold';
      case 'Cancelled': case 'cancelled': case 'rejected': case 'closed': case 'unavailable': return 'bg-red-500/15 border border-red-500/30 text-red-800 font-semibold';
      default: return 'bg-gray-500/15 border border-gray-500/30 text-gray-800 font-semibold';
    }
  };

  const formatDateTime = value => {
    if (!value) return '-';
    return new Date(value).toLocaleString('en-PK', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const handleCancelBooking = eventId => {
    toast(t => (<div className="flex flex-col gap-2"><p className="font-semibold">Cancel this booking?</p><div className="flex gap-2"><button onClick={() => { setUpcomingEvents(upcomingEvents.filter(e => e.id !== eventId)); toast.dismiss(t.id); toast.success('Booking cancelled successfully'); }} className="bg-red-500 text-white px-3 py-1 rounded-lg text-sm">Yes, Cancel</button><button onClick={() => toast.dismiss(t.id)} className="bg-gray-300 px-3 py-1 rounded-lg text-sm">No</button></div></div>), { duration: 5000 });
  };
  const handleWriteReview = () => { toast.success('Redirecting to review page...'); setTimeout(() => navigate('/reviews'), 1000); };
  const handleReplan = event => { toast.success(`Re-planning "${event.name}" - Redirecting to AI Planner...`); setTimeout(() => navigate('/plan-event'), 1000); };
  const handleUseCakeAgain = cake => { toast.success(`Loading "${cake.name}" into Cake Builder...`); setTimeout(() => navigate('/cake-builder'), 1000); };
  const handleDeleteCake = cakeId => { setCakeDesigns(cakeDesigns.filter(c => c.id !== cakeId)); toast.success('Cake design deleted'); };
  const handleToggleLike = serviceId => { setSavedServices(savedServices.map(s => s.id === serviceId ? { ...s, liked: !s.liked } : s)); toast.success('Service removed from saved'); };
  const handleBookNow = service => { toast.success(`Booking "${service.name}" - Redirecting...`); setTimeout(() => navigate('/booking'), 1000); };
  const handleUpdateProfile = () => { toast.success('Profile updated successfully!'); };
  const handleChangePassword = () => { if (passwordData.newPassword !== passwordData.confirmPassword) { toast.error('New passwords do not match!'); return; } if (passwordData.newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; } toast.success('Password changed successfully!'); setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' }); };
  const handleDeleteAccount = () => { toast.success('Account deleted. Redirecting to home...'); setTimeout(() => navigate('/'), 2000); };
  const handleDownloadInvoice = bookingId => { toast.success(`Downloading invoice for booking ${bookingId}...`); };
  const handleViewReceipt = bookingId => { toast.success(`Viewing receipt for booking ${bookingId}...`); };

  const renderStars = rating => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= rating) stars.push(<FaStar key={i} className="w-4 h-4 text-gold" />);
      else if (i - 0.5 === rating) stars.push(<FaStarHalfAlt key={i} className="w-4 h-4 text-gold" />);
      else stars.push(<FaRegStar key={i} className="w-4 h-4 text-gold/50" />);
    }
    return stars;
  };

  useEffect(() => {
    // Load data for default tab on mount
    if (activeTab === 'my-reviews') fetchUserReviews();
    if (activeTab === 'my-messages') fetchUserMessages();
  }, [activeTab, fetchUserReviews, fetchUserMessages]);

  return (<div className="pt-32 pb-16 min-h-screen">
    <div className="container mx-auto px-4">
      <div className="text-center mb-8">
        <div className="section-badge inline-flex items-center gap-2"><FaUser className="w-4 h-4 text-gold" /> My Account</div>
        <h1 className="section-title">Dashboard</h1>
        <p className="section-subtitle">Welcome back, {userData.name}!</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5 mb-8 border-b border-maroon/15 pb-5">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return <button key={tab.id} onClick={() => switchTab(tab.id)} className={`flex items-center gap-2 px-4.5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${activeTab === tab.id ? 'bg-gradient-to-r from-maroon to-maroon-light text-white shadow-md shadow-maroon/20 border-2 border-gold scale-[1.02]' : 'text-text-dark bg-white/60 border border-maroon/15 hover:bg-white hover:border-gold/50 hover:scale-[1.01]'}`}><Icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-gold' : 'text-maroon/70'}`} /><span>{tab.label}</span></button>;
        })}
      </div>
      <motion.div key={activeTab} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-4">
        {activeTab === 'upcoming' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">Upcoming Events</h2>
          {upcomingEvents.length === 0 ? <div className="glass-card p-8 text-center"><p className="text-text-soft">No upcoming events. Start planning now!</p><Link to="/plan-event" className="btn-primary inline-block mt-4">Plan New Event</Link></div> : <div className="grid grid-cols-1 md:grid-cols-2 gap-6">{upcomingEvents.map(event => (<div key={event.id} className="glass-card overflow-hidden"><div className="flex gap-4 p-4"><img src={event.image} alt={event.name} className="w-24 h-24 rounded-xl object-cover" /><div className="flex-1"><h3 className="font-semibold text-text-dark">{event.name}</h3><p className="text-sm text-text-soft flex items-center gap-1 mt-1"><FaCalendarAlt className="w-3 h-3" /> {event.date}</p><p className="text-sm text-text-soft flex items-center gap-1"><FaMapMarkerAlt className="w-3 h-3" /> {event.location}</p><div className="flex flex-wrap gap-2 mt-2"><span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(event.status)}`}>{event.status}</span></div><div className="flex gap-2 mt-3"><button className="text-maroon hover:text-gold text-sm flex items-center gap-1"><FaEye /> View Details</button><button onClick={() => handleCancelBooking(event.id)} className="text-red-500 hover:text-red-700 text-sm flex items-center gap-1"><FaTrash /> Cancel</button></div></div></div></div>))}</div>}
        </>}
        {activeTab === 'past' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">Past Events</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">{pastEvents.map(event => (<div key={event.id} className="glass-card overflow-hidden"><div className="flex gap-4 p-4"><img src={event.image} alt={event.name} className="w-24 h-24 rounded-xl object-cover" /><div className="flex-1"><h3 className="font-semibold text-text-dark">{event.name}</h3><p className="text-sm text-text-soft flex items-center gap-1 mt-1"><FaCalendarAlt className="w-3 h-3" /> {event.date}</p><div className="flex gap-2 mt-3">{!event.reviewed && <button onClick={handleWriteReview} className="text-gold text-sm flex items-center gap-1"><FaStar /> Write Review</button>}<button onClick={() => handleReplan(event)} className="text-maroon text-sm flex items-center gap-1"><FaRedo /> Re-plan</button></div></div></div></div>))}</div>
        </>}
        {activeTab === 'cakes' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">My Cake Designs</h2>
          {cakeDesigns.length === 0 ? <div className="glass-card p-8 text-center"><p className="text-text-soft">No saved cake designs. Create one now!</p><Link to="/cake-builder" className="btn-primary inline-block mt-4">Create Cake</Link></div> : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{cakeDesigns.map(cake => (<div key={cake.id} className="glass-card overflow-hidden"><img src={cake.image} alt={cake.name} className="w-full h-48 object-cover" /><div className="p-4"><h3 className="font-semibold text-text-dark">{cake.name}</h3><p className="text-sm text-text-soft mt-1">{cake.description}</p><p className="text-maroon font-bold mt-2">PKR {cake.price.toLocaleString()}</p><div className="flex gap-2 mt-3"><button onClick={() => handleUseCakeAgain(cake)} className="flex-1 bg-gradient-to-r from-maroon to-maroon-light text-white py-1 rounded-full text-sm">Use Again</button><button onClick={() => handleDeleteCake(cake.id)} className="px-3 py-1 border border-red-500 text-red-500 rounded-full text-sm hover:bg-red-500 hover:text-white transition-colors"><FaTrash /></button></div></div></div>))}</div>}
        </>}
        {activeTab === 'services' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">Saved Services</h2>
          {savedServices.filter(s => s.liked).length === 0 ? <div className="glass-card p-8 text-center"><p className="text-text-soft">No saved services. Browse and save your favorites!</p><Link to="/services" className="btn-primary inline-block mt-4">Browse Services</Link></div> : <div className="space-y-3">{savedServices.filter(s => s.liked).map(service => (<div key={service.id} className="glass-card p-4"><div className="flex gap-4 items-center"><img src={service.image} alt={service.name} className="w-16 h-16 rounded-xl object-cover" /><div className="flex-1"><h3 className="font-semibold text-text-dark">{service.name}</h3><p className="text-sm text-text-soft">{service.category}</p><p className="text-maroon font-bold">PKR {service.price.toLocaleString()}</p></div><div className="flex gap-2"><button onClick={() => handleBookNow(service)} className="px-4 py-2 bg-gradient-to-r from-maroon to-maroon-light text-white rounded-full text-sm">Book Now</button><button onClick={() => handleToggleLike(service.id)} className="p-2 text-red-500 hover:text-red-700 transition-colors"><FaHeart /></button></div></div></div>))}</div>}
        </>}
        {activeTab === 'bookings' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">Booking History</h2>
          <div className="overflow-x-auto"><table className="w-full"><thead className="bg-white/50 rounded-xl"><tr className="border-b border-maroon/20"><th className="p-3 text-left text-text-dark">Booking ID</th><th className="p-3 text-left text-text-dark">Event Type</th><th className="p-3 text-left text-text-dark">Date</th><th className="p-3 text-left text-text-dark">Total Amount</th><th className="p-3 text-left text-text-dark">Status</th><th className="p-3 text-left text-text-dark">Actions</th></tr></thead><tbody>{bookingHistory.map(booking => (<tr key={booking.id} className="border-b border-maroon/10 hover:bg-white/30 transition-colors"><td className="p-3 text-text-dark font-mono text-sm">{booking.id}</td><td className="p-3 text-text-dark">{booking.eventType}</td><td className="p-3 text-text-soft">{booking.date}</td><td className="p-3 text-maroon font-bold">PKR {booking.totalAmount.toLocaleString()}</td><td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(booking.status)}`}>{booking.status}</span></td><td className="p-3"><div className="flex gap-2"><button onClick={() => handleDownloadInvoice(booking.id)} className="text-gold hover:text-gold-soft transition-colors" title="Download Invoice"><FaDownload /></button><button onClick={() => handleViewReceipt(booking.id)} className="text-maroon hover:text-maroon-light transition-colors" title="View Receipt"><FaReceipt /></button></div></td></tr>))}</tbody></table></div>
        </>}
        {activeTab === 'my-reviews' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">My Reviews</h2>
          {reviewsLoading && <div className="flex items-center justify-center gap-2 py-12 text-text-soft"><FaStar className="animate-spin" /> Loading reviews...</div>}
          {reviewsError && <div className="glass-card p-6 text-center text-red-500">{reviewsError}</div>}
          {!reviewsLoading && !reviewsError && userReviews.length === 0 && <div className="glass-card p-8 text-center"><p className="text-text-soft">You haven't submitted any reviews yet.</p><button onClick={handleWriteReview} className="btn-primary inline-block mt-4">Write Your First Review</button></div>}
          {!reviewsLoading && userReviews.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 gap-6">{userReviews.map(review => { const stars = renderStars(review.rating); return (<div key={review._id} className="glass-card p-5 relative"><div className="flex items-start gap-3 mb-3"><div className="w-12 h-12 rounded-full bg-maroon/10 flex items-center justify-center text-maroon text-lg font-bold">{review.user?.name?.charAt(0) || 'U'}</div><div><h3 className="font-semibold text-text-dark">{review.user?.name || 'You'}</h3><div className="flex items-center gap-2 flex-wrap"><span className="text-xs bg-maroon/10 text-maroon px-2 py-0.5 rounded-full">{(review.eventType || 'general').charAt(0).toUpperCase() + (review.eventType || 'general').slice(1)}</span><span className="text-xs text-text-soft">{new Date(review.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}</span><span className={`text-xs rounded-full px-2 py-0.5 font-semibold ${getStatusBadge(review.status)}`}>{review.status}</span></div></div></div><div className="flex gap-0.5 mb-3">{stars}</div><p className="text-text-soft text-sm leading-relaxed mb-3">"{review.comment}"</p><div className="flex items-center gap-2 text-xs text-text-soft"><span className="flex items-center gap-1"><FaThumbsUp className="w-3 h-3" />{review.helpfulBy?.length || 0} helpful</span></div>{review.adminReply && <div className="mt-3 rounded-xl border border-gold/35 bg-gold/10 p-3 text-sm text-text-dark"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-maroon flex items-center gap-1"><FaReply className="w-3 h-3" /> WishGenie Admin</b>{review.adminReplyAt && <span className="text-xs text-text-soft">{formatDateTime(review.adminReplyAt)}</span>}</div><p className="mt-1">{review.adminReply}</p></div>}{review.adminLikedBy && <div className="mt-2 flex items-center gap-1 text-xs text-maroon font-semibold"><FaHeart className="w-3 h-3" /> Admin liked this review{review.adminLikedAt && <span className="text-text-soft font-normal">({formatDateTime(review.adminLikedAt)})</span>}</div>}</div>); })}</div>}
        </>}
        {activeTab === 'my-messages' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">My Contact Messages</h2>
          {messagesLoading && <div className="flex items-center justify-center gap-2 py-12 text-text-soft"><FaEnvelope className="animate-spin" /> Loading messages...</div>}
          {messagesError && <div className="glass-card p-6 text-center text-red-500">{messagesError}</div>}
          {!messagesLoading && !messagesError && userMessages.length === 0 && <div className="glass-card p-8 text-center"><p className="text-text-soft">You haven't sent any contact messages yet.</p><Link to="/contact" className="btn-primary inline-block mt-4">Send a Message</Link></div>}
          {!messagesLoading && userMessages.length > 0 && <div className="space-y-4">{userMessages.map(msg => (<div key={msg._id} className="glass-card p-5"><div className="flex flex-wrap items-center justify-between gap-2 mb-3"><div><h3 className="font-semibold text-text-dark">{msg.subject || 'Contact Message'}</h3><p className="text-xs text-text-soft mt-1">Sent {formatDateTime(msg.createdAt)}</p></div><span className={`text-xs rounded-full border px-2.5 py-1 font-semibold ${getStatusBadge(msg.status)}`}>{msg.status}</span></div><div className="text-sm text-text-soft space-y-1"><p><b>Type:</b> {msg.queryType}</p><p><b>Message:</b> {msg.message}</p></div>{msg.adminReply && <div className="mt-4 rounded-xl border border-[#8c1748]/20 bg-[#8c1748]/5 p-4"><div className="flex flex-wrap items-center justify-between gap-2 mb-2"><b className="text-sm text-maroon flex items-center gap-1"><FaReply className="w-3 h-3" /> WishGenie Admin Reply</b>{msg.adminReplyAt && <span className="text-xs text-text-soft">{formatDateTime(msg.adminReplyAt)}</span>}</div><p className="text-sm text-text-dark">{msg.adminReply}</p></div>}{!msg.adminReply && msg.status !== 'new' && <p className="mt-3 text-xs text-text-soft italic">Awaiting admin response...</p>}</div>))}</div>}
        </>}
        {activeTab === 'settings' && <>
          <h2 className="font-berkshire text-2xl text-text-dark">Account Settings</h2>
          <div className="glass-card p-6">
            <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2"><FaUser className="text-gold" /> Profile Information</h3>
            <div className="space-y-4">
              <div><label className="block text-text-dark text-sm mb-1">Full Name</label><input type="text" value={userData.name} onChange={e => setUserData({ ...userData, name: e.target.value })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" /></div>
              <div><label className="block text-text-dark text-sm mb-1">Email Address</label><input type="email" value={userData.email} onChange={e => setUserData({ ...userData, email: e.target.value })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" /></div>
              <button onClick={handleUpdateProfile} className="bg-gradient-to-r from-maroon to-maroon-light text-white px-6 py-2 rounded-full flex items-center gap-2"><FaSave /> Update Profile</button>
            </div>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2"><FaLock className="text-gold" /> Change Password</h3>
            <div className="space-y-4">
              <div><label className="block text-text-dark text-sm mb-1">Current Password</label><input type="password" value={passwordData.oldPassword} onChange={e => setPasswordData({ ...passwordData, oldPassword: e.target.value })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" /></div>
              <div><label className="block text-text-dark text-sm mb-1">New Password</label><input type="password" value={passwordData.newPassword} onChange={e => setPasswordData({ ...passwordData, newPassword: e.target.value })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" /></div>
              <div><label className="block text-text-dark text-sm mb-1">Confirm New Password</label><input type="password" value={passwordData.confirmPassword} onChange={e => setPasswordData({ ...passwordData, confirmPassword: e.target.value })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" /></div>
              <button onClick={handleChangePassword} className="bg-gradient-to-r from-maroon to-maroon-light text-white px-6 py-2 rounded-full">Change Password</button>
            </div>
          </div>
          <div className="glass-card p-6">
            <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2"><FaBell className="text-gold" /> Notifications</h3>
            <div className="flex items-center justify-between"><span className="text-text-dark">Email Notifications</span><button onClick={() => setNotificationEnabled(!notificationEnabled)} className={`w-12 h-6 rounded-full transition-colors ${notificationEnabled ? 'bg-maroon' : 'bg-gray-400'}`}><div className={`w-5 h-5 bg-white rounded-full transition-transform ${notificationEnabled ? 'translate-x-6' : 'translate-x-1'}`} /></button></div>
          </div>
          <div className="glass-card p-6 border-red-500/30">
            <h3 className="font-berkshire text-xl text-red-600 mb-4 flex items-center gap-2"><FaExclamationTriangle /> Delete Account</h3>
            <p className="text-text-soft mb-4">Once you delete your account, all your data will be permanently removed.</p>
            <button onClick={() => setShowDeleteConfirm(true)} className="bg-red-600 text-white px-6 py-2 rounded-full hover:bg-red-700 transition-colors">Delete Account</button>
          </div>
          {showDeleteConfirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"><div className="bg-white rounded-3xl p-6 max-w-md w-full"><h3 className="font-berkshire text-2xl text-red-600 mb-4">Confirm Deletion</h3><p className="text-text-soft mb-6">Are you sure you want to delete your account? This action cannot be undone.</p><div className="flex gap-3"><button onClick={handleDeleteAccount} className="flex-1 bg-red-600 text-white py-2 rounded-full">Yes, Delete</button><button onClick={() => setShowDeleteConfirm(false)} className="flex-1 border-2 border-maroon/20 py-2 rounded-full">Cancel</button></div></div></div>}
        </>}
      </motion.div>
    </div>
  </div>);
}

export default Dashboard;
