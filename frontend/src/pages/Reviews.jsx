import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaStar, FaStarHalfAlt, FaRegStar, FaUserCircle, FaThumbsUp, FaCamera, FaTimes, FaCheckCircle, FaSortAmountDown, FaFilter, FaEdit, FaTrashAlt, FaReply } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { listReviews } from '../api/catalogApi';
import client from '../api/client';
import { getSiteContent } from '../api/contentApi';
const normalizeReview = (review, defaultName = 'WishGenie customer') => ({
  ...review,
  id: review._id || review.id,
  name: review.user?.name || review.name || defaultName,
  createdAt: review.createdAt || new Date().toISOString(),
  date: new Date(review.createdAt || Date.now()).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }),
  helpful: review.helpfulBy?.length || review.helpful || 0,
  avatar: review.user?.profileImage || review.avatar || '',
  photos: review.photos || [],
  userId: review.user?._id || (typeof review.user === 'string' ? review.user : review.userId),
  eventType: review.eventType || review.event?.category || 'event',
  status: review.status || 'pending',
  adminReplyAtText: review.adminReplyAt ? new Date(review.adminReplyAt).toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) : '',
  adminLiked: Boolean(review.adminLikedBy),
  adminLikedAtText: review.adminLikedAt ? new Date(review.adminLikedAt).toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }) : ''
});
function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [eventTypeOptions, setEventTypeOptions] = useState([]);
  const [sortBy, setSortBy] = useState("newest");
  const [selectedEventTypes, setSelectedEventTypes] = useState([]);
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [showEditReview, setShowEditReview] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [helpfulClicked, setHelpfulClicked] = useState({});
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('wishgenie_user') || 'null');
    } catch {
      return null;
    }
  })();
  const currentUserId = currentUser?._id;
  const isLoggedIn = Boolean(currentUser?.isLoggedIn && localStorage.getItem('wishgenie_access_token'));
  const hasCompletedEvent = isLoggedIn;
  const isAdmin = currentUser?.role === 'admin';
  useEffect(() => {
    let active = true;
    getSiteContent("reviews").then(response => {
      if (active) setEventTypeOptions(response.data?.data?.eventTypeOptions || []);
    }).catch(() => {
      if (active) setEventTypeOptions([]);
    });
    listReviews().then(response => {
      if (!active) return;
      setReviews((response.data || []).map(r => normalizeReview(r, currentUser?.name)));
    }).catch(() => {
      if (active) setReviews([]);
    });
    return () => {
      active = false;
    };
  }, []);
  const [reviewForm, setReviewForm] = useState({
    name: currentUser?.name || "",
    rating: 5,
    comment: "",
    eventType: "wedding",
    photos: []
  });
  const totalReviews = reviews.length;
  const averageRating = totalReviews ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1) : "0.0";
  const ratingDistribution = {
    5: reviews.filter(r => r.rating === 5).length,
    4: reviews.filter(r => r.rating === 4).length,
    3: reviews.filter(r => r.rating === 3).length,
    2: reviews.filter(r => r.rating === 2).length,
    1: reviews.filter(r => r.rating === 1).length
  };
  const maxCount = Math.max(1, ...Object.values(ratingDistribution));
  let filteredReviews = reviews;
  if (selectedEventTypes.length > 0) {
    filteredReviews = filteredReviews.filter(r => selectedEventTypes.includes(r.eventType));
  }
  const sortedReviews = [...filteredReviews].sort((a, b) => {
    if (sortBy === "newest") {
      const timeA = new Date(a.createdAt || a.date).getTime();
      const timeB = new Date(b.createdAt || b.date).getTime();
      return timeB - timeA;
    } else if (sortBy === "highest") {
      return b.rating - a.rating;
    } else if (sortBy === "lowest") {
      return a.rating - b.rating;
    }
    return 0;
  });
  const canModifyReview = review => {
    return isAdmin || String(review.userId) === String(currentUserId);
  };
  const handleHelpful = async reviewId => {
    if (!isLoggedIn) {
      toast.error('Please log in to mark a review helpful');
      return;
    }
    if (helpfulClicked[reviewId]) {
      toast.info("You already marked this as helpful");
      return;
    }
    try {
      const response = await client.post(`/reviews/${reviewId}/helpful`);
      setHelpfulClicked({
        ...helpfulClicked,
        [reviewId]: true
      });
      setReviews(reviews.map(r => r.id === reviewId ? {
        ...r,
        helpful: response.data?.helpfulCount ?? response.helpfulCount ?? r.helpful + 1
      } : r));
      toast.success("Thanks for your feedback!");
    } catch (error) {
      toast.error(error.message || 'Could not update this review');
    }
  };
  const handleAdminReply = async review => {
    const adminReply = window.prompt(`Reply to ${review.name}:`, review.adminReply || '');
    if (adminReply === null || !adminReply.trim()) return;
    try {
      const response = await client.patch(`/reviews/${review.id}/reply`, {
        adminReply: adminReply.trim(),
        status: 'approved'
      });
      const updated = normalizeReview(response.data || response);
      setReviews(reviews.map(item => item.id === review.id ? updated : item));
      toast.success('Admin reply saved and review approved.');
    } catch (error) {
      toast.error(error.message || 'Could not save the admin reply');
    }
  };
  const toggleEventType = typeId => {
    if (selectedEventTypes.includes(typeId)) {
      setSelectedEventTypes(selectedEventTypes.filter(t => t !== typeId));
    } else {
      setSelectedEventTypes([...selectedEventTypes, typeId]);
    }
  };
  const handleEditReview = review => {
    setEditingReview(review);
    setReviewForm({
      name: review.name,
      rating: review.rating,
      comment: review.comment,
      eventType: review.eventType,
      photos: review.photos || []
    });
    setShowEditReview(true);
  };
  const handleUpdateReview = async () => {
    if (!reviewForm.name || !reviewForm.comment) {
      toast.error("Please fill all required fields");
      return;
    }
    if (reviewForm.comment.length < 20) {
      toast.error("Please write at least 20 characters");
      return;
    }
    try {
      const res = await client.patch(`/reviews/${editingReview.id}`, {
        rating: reviewForm.rating,
        comment: reviewForm.comment,
        eventType: reviewForm.eventType
      });
      const updatedObj = res.data || res;
      const updatedNorm = normalizeReview(updatedObj, reviewForm.name);
      setReviews(reviews.map(r => r.id === editingReview.id ? updatedNorm : r));
      toast.success("Review updated successfully!");
      setShowEditReview(false);
      setEditingReview(null);
      setReviewForm({
        name: currentUser?.name || "",
        rating: 5,
        comment: "",
        eventType: "wedding",
        photos: []
      });
    } catch (error) {
      toast.error(error.message || 'Could not update review');
    }
  };
  const handleDeleteReview = reviewId => {
    toast(t => <div className="flex flex-col gap-2">
        <p className="font-semibold">Delete this review?</p>
        <div className="flex gap-2">
          <button onClick={async () => {
          try {
            await client.delete(`/reviews/${reviewId}`);
            setReviews(reviews.filter(r => r.id !== reviewId));
            toast.dismiss(t.id);
            toast.success("Review deleted successfully");
          } catch (error) {
            toast.error(error.message || 'Could not delete review');
          }
        }} className="bg-red-500 text-white px-3 py-1 rounded-lg text-sm">
            Yes, Delete
          </button>
          <button onClick={() => toast.dismiss(t.id)} className="bg-gray-300 px-3 py-1 rounded-lg text-sm">
            Cancel
          </button>
        </div>
      </div>, {
      duration: 5000
    });
  };
  const handleSubmitReview = async () => {
    if (!isLoggedIn) {
      toast.error('Please log in to submit a review');
      return;
    }
    if (!reviewForm.name || !reviewForm.comment) {
      toast.error("Please fill all required fields");
      return;
    }
    if (reviewForm.comment.length < 20) {
      toast.error("Please write at least 20 characters");
      return;
    }
    try {
      const res = await client.post('/reviews', {
        rating: reviewForm.rating,
        comment: reviewForm.comment,
        eventType: reviewForm.eventType,
        targetType: 'general'
      });
      const rawReview = res.data || res;
      const newReview = normalizeReview({
        ...rawReview,
        user: rawReview.user || { name: reviewForm.name || currentUser?.name, profileImage: currentUser?.profileImage }
      }, reviewForm.name || currentUser?.name);

      setReviews(prev => [newReview, ...prev.filter(r => r.id !== newReview.id)]);
      toast.success(newReview.status === 'approved' ? 'Review published successfully!' : 'Review submitted successfully!');
      setShowWriteReview(false);
      setReviewForm({
        name: currentUser?.name || "",
        rating: 5,
        comment: "",
        eventType: "wedding",
        photos: []
      });

      // Background refetch to ensure 100% sync
      listReviews().then(response => {
        if (response?.data) {
          setReviews(response.data.map(r => normalizeReview(r, currentUser?.name)));
        }
      }).catch(() => {});
    } catch (error) {
      toast.error(error.message || 'Could not submit review');
    }
  };
  const renderStars = rating => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= rating) {
        stars.push(<FaStar key={i} className="w-4 h-4 text-gold" />);
      } else if (i - 0.5 === rating) {
        stars.push(<FaStarHalfAlt key={i} className="w-4 h-4 text-gold" />);
      } else {
        stars.push(<FaRegStar key={i} className="w-4 h-4 text-gold/50" />);
      }
    }
    return stars;
  };
  return <div className="pt-32 pb-16 min-h-screen">
      <div className="container mx-auto px-4">
        
        {}
        <div className="text-center mb-8">
          <div className="section-badge">⭐ Client Testimonials</div>
          <h1 className="section-title">What Our Clients Say</h1>
          <p className="section-subtitle">Real reviews from happy customers across Pakistan</p>
        </div>

        {}
        <div className="glass-card p-6 mb-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div className="text-center">
              <div className="text-5xl font-bold text-maroon">{averageRating}</div>
              <div className="flex justify-center gap-1 my-2">
                {renderStars(parseFloat(averageRating))}
              </div>
              <div className="text-text-soft">out of 5</div>
              <div className="text-text-dark font-semibold mt-2">{totalReviews} reviews</div>
            </div>

            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map(star => <div key={star} className="flex items-center gap-3">
                  <div className="w-12 text-text-dark font-semibold">{star} ★</div>
                  <div className="flex-1 h-6 bg-maroon/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-gold to-gold-soft rounded-full" style={{
                  width: `${ratingDistribution[star] / maxCount * 100}%`
                }} />
                  </div>
                  <div className="w-12 text-text-soft text-sm">{ratingDistribution[star]}</div>
                </div>)}
            </div>
          </div>
        </div>

        {}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div className="flex items-center gap-2">
            <FaSortAmountDown className="text-gold" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="px-4 py-2 bg-white/50 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none text-text-dark">
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <FaFilter className="text-gold" />
            {eventTypeOptions.map(type => <label key={type.id} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={selectedEventTypes.includes(type.id)} onChange={() => toggleEventType(type.id)} className="w-4 h-4 accent-maroon rounded" />
                <span className="text-sm text-text-dark">{type.label}</span>
              </label>)}
          </div>

          {isLoggedIn && hasCompletedEvent && <button onClick={() => setShowWriteReview(true)} className="bg-gradient-to-r from-maroon to-maroon-light text-white px-6 py-2 rounded-full font-semibold flex items-center gap-2 hover:shadow-lg transition-all">
              <FaStar /> Write a Review
            </button>}
        </div>

        {}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedReviews.map((review, idx) => <motion.div key={review.id} initial={{
          opacity: 0,
          y: 20
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          delay: idx % 12 * 0.05
        }} className="glass-card p-5 hover:-translate-y-1 transition-all duration-300 relative">
              {}
              {canModifyReview(review) && <div className="absolute top-3 right-3 flex gap-1">
                  <button onClick={() => handleEditReview(review)} className="p-1.5 text-gold hover:text-gold-soft transition-colors rounded-full hover:bg-white/50" title="Edit Review">
                    <FaEdit className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDeleteReview(review.id)} className="p-1.5 text-red-500 hover:text-red-700 transition-colors rounded-full hover:bg-white/50" title="Delete Review">
                    <FaTrashAlt className="w-3.5 h-3.5" />
                  </button>
                </div>}

              {}
              <div className="flex items-start gap-3 mb-3">
                {review.avatar ? <img src={review.avatar} alt={review.name} className="w-12 h-12 rounded-full object-cover" /> : <FaUserCircle className="w-12 h-12 text-text-soft" />}
                <div>
                  <h3 className="font-semibold text-text-dark">{review.name}</h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs bg-maroon/10 text-maroon px-2 py-0.5 rounded-full">
                      {String(review.eventType || 'event').charAt(0).toUpperCase() + String(review.eventType || 'event').slice(1)}
                    </span>
                    <span className="text-xs text-text-soft">{review.date}</span>
                    {review.status === 'pending' && (String(review.userId) === String(currentUserId) || isAdmin) && <span className="text-xs rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 px-2.5 py-0.5 font-semibold flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>Pending approval</span>}
                  </div>
                </div>
              </div>

              {}
              <div className="flex gap-0.5 mb-3">
                {renderStars(review.rating)}
              </div>

              {}
              <p className="text-text-soft text-sm leading-relaxed mb-3 line-clamp-3">
                "{review.comment}"
              </p>

              {}
              {review.photos && review.photos.length > 0 && <div className="flex gap-2 mb-3">
                  {review.photos.map((photo, i) => <img key={i} src={photo} alt="" className="w-16 h-16 rounded-lg object-cover" />)}
                </div>}

              {}
              <button onClick={() => handleHelpful(review.id)} className={`flex items-center gap-2 text-sm transition-colors ${helpfulClicked[review.id] ? 'text-green-600' : 'text-text-soft hover:text-gold'}`} disabled={helpfulClicked[review.id]}>
                <FaThumbsUp className="w-4 h-4" />
                <span>Was this review helpful? ({review.helpful})</span>
              </button>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-text-soft">
                {review.adminLiked && <span className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1 font-semibold text-maroon">WishGenie Admin liked this review</span>}
              </div>
              {isAdmin && <button onClick={() => handleAdminReply(review)} className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold bg-gold/10 px-3 py-1.5 text-xs font-semibold text-maroon transition hover:bg-gold/20"><FaReply />{review.adminReply ? 'Edit Admin Reply' : 'Reply as Admin'}</button>}
              {review.adminReply && <div className="mt-3 rounded-xl border border-gold/35 bg-gold/10 p-3 text-sm text-text-dark"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-maroon">WishGenie Admin</b>{review.adminReplyAtText && <span className="text-xs text-text-soft">{review.adminReplyAtText}</span>}</div><p className="mt-1">{review.adminReply}</p></div>}
            </motion.div>)}
        </div>

        {}
        <AnimatePresence>
          {showWriteReview && <motion.div initial={{
          opacity: 0
        }} animate={{
          opacity: 1
        }} exit={{
          opacity: 0
        }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setShowWriteReview(false)}>
              <motion.div initial={{
            scale: 0.9,
            opacity: 0
          }} animate={{
            scale: 1,
            opacity: 1
          }} exit={{
            scale: 0.9,
            opacity: 0
          }} className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="font-berkshire text-2xl text-text-dark">Write a Review</h2>
                    <button onClick={() => setShowWriteReview(false)} className="text-text-soft hover:text-maroon">
                      <FaTimes className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-text-dark text-sm mb-1">Your Name *</label>
                      <input type="text" value={reviewForm.name} onChange={e => setReviewForm({
                    ...reviewForm,
                    name: e.target.value
                  })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" placeholder="Enter your name" />
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Event Type *</label>
                      <select value={reviewForm.eventType} onChange={e => setReviewForm({
                    ...reviewForm,
                    eventType: e.target.value
                  })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none">
                        {eventTypeOptions.map(type => <option key={type.id} value={type.id}>{type.label}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Rating *</label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(star => <button key={star} onClick={() => setReviewForm({
                      ...reviewForm,
                      rating: star
                    })} className="text-2xl transition-transform hover:scale-110">
                            {star <= reviewForm.rating ? <FaStar className="text-gold" /> : <FaRegStar className="text-gold/50" />}
                          </button>)}
                      </div>
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Your Review *</label>
                      <textarea value={reviewForm.comment} onChange={e => setReviewForm({
                    ...reviewForm,
                    comment: e.target.value
                  })} rows="4" className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none resize-none" placeholder="Share your experience with WishGenie... (min 20 characters)" />
                      <p className="text-xs text-text-soft mt-1">{reviewForm.comment.length}/500+ characters</p>
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Upload Photos (Optional)</label>
                      <div className="border-2 border-dashed border-maroon/20 rounded-xl p-4 text-center cursor-pointer hover:border-gold transition-colors">
                        <FaCamera className="w-8 h-8 text-text-soft mx-auto mb-2" />
                        <p className="text-text-soft text-sm">Click to upload photos</p>
                        <p className="text-text-soft text-xs">PNG, JPG up to 5MB</p>
                      </div>
                    </div>

                    <button onClick={handleSubmitReview} className="w-full bg-gradient-to-r from-maroon to-maroon-light text-white py-3 rounded-full font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-all">
                      <FaCheckCircle /> Submit Review
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>}
        </AnimatePresence>

        {}
        <AnimatePresence>
          {showEditReview && editingReview && <motion.div initial={{
          opacity: 0
        }} animate={{
          opacity: 1
        }} exit={{
          opacity: 0
        }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setShowEditReview(false)}>
              <motion.div initial={{
            scale: 0.9,
            opacity: 0
          }} animate={{
            scale: 1,
            opacity: 1
          }} exit={{
            scale: 0.9,
            opacity: 0
          }} className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="font-berkshire text-2xl text-text-dark">Edit Review</h2>
                    <button onClick={() => setShowEditReview(false)} className="text-text-soft hover:text-maroon">
                      <FaTimes className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-text-dark text-sm mb-1">Your Name *</label>
                      <input type="text" value={reviewForm.name} onChange={e => setReviewForm({
                    ...reviewForm,
                    name: e.target.value
                  })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none" />
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Event Type *</label>
                      <select value={reviewForm.eventType} onChange={e => setReviewForm({
                    ...reviewForm,
                    eventType: e.target.value
                  })} className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none">
                        {eventTypeOptions.map(type => <option key={type.id} value={type.id}>{type.label}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Rating *</label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(star => <button key={star} onClick={() => setReviewForm({
                      ...reviewForm,
                      rating: star
                    })} className="text-2xl transition-transform hover:scale-110">
                            {star <= reviewForm.rating ? <FaStar className="text-gold" /> : <FaRegStar className="text-gold/50" />}
                          </button>)}
                      </div>
                    </div>

                    <div>
                      <label className="block text-text-dark text-sm mb-1">Your Review *</label>
                      <textarea value={reviewForm.comment} onChange={e => setReviewForm({
                    ...reviewForm,
                    comment: e.target.value
                  })} rows="4" className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none resize-none" />
                      <p className="text-xs text-text-soft mt-1">{reviewForm.comment.length}/500+ characters</p>
                    </div>

                    <button onClick={handleUpdateReview} className="w-full bg-gradient-to-r from-maroon to-maroon-light text-white py-3 rounded-full font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-all">
                      <FaCheckCircle /> Update Review
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>}
        </AnimatePresence>
      </div>
    </div>;
}
export default Reviews;
