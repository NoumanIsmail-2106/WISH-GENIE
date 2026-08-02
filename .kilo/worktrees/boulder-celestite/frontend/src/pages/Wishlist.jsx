import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaHeart, FaRegHeart, FaSearch, FaTrash } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useWishlist } from '../context/WishlistContext';
export default function Wishlist() {
  const navigate = useNavigate();
  const {
    wishlist,
    remove,
    clear
  } = useWishlist();
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const items = useMemo(() => (tab === 'all' ? Object.entries(wishlist).flatMap(([type, values]) => values.map(item => ({
    ...item,
    type
  }))) : wishlist[tab] || []).filter(item => item.title?.toLowerCase().includes(query.toLowerCase())), [wishlist, tab, query]);
  const removeWithUndo = item => {
    remove(item.type, item.id);
    toast.success('Removed from Wishlist', {
      id: 'wishlist-remove',
      duration: 5000
    });
  };
  return <div className="min-h-screen bg-[#fffaf5] pb-16"><section className="max-w-6xl mx-auto px-5 pt-14 pb-12 text-center"><span className="text-maroon text-sm border border-gold rounded-full px-3 py-1">Your Personal Inspiration Vault</span><h1 className="font-berkshire text-5xl text-text-dark mt-5">Your Saved Wishes</h1><p className="text-text-soft max-w-2xl mx-auto mt-3">Every celebration you loved is waiting here. Compare favourites and turn one into a real plan.</p><div className="flex justify-center gap-7 mt-7 text-sm"><b className="text-maroon">{wishlist.events.length} Saved Events</b><b className="text-maroon">{wishlist.services.length} Saved Services</b><b className="text-maroon">{wishlist.cakes.length} Cake Designs</b></div></section><section className="max-w-6xl mx-auto px-5"><div className="flex flex-wrap items-center gap-3 border-b border-gold/30 pb-4"><div className="flex gap-2">{[['all', 'All'], ['events', 'Events'], ['services', 'Services'], ['cakes', 'Cake Designs']].map(([id, label]) => <button key={id} onClick={() => setTab(id)} className={`px-3 py-2 text-sm ${tab === id ? 'text-maroon border-b-2 border-gold font-semibold' : 'text-text-soft'}`}>{label}</button>)}</div><div className="ml-auto flex gap-2"><label className="relative"><FaSearch className="absolute left-3 top-3 text-gold" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your saved wishes..." className="pl-9 p-2 border rounded-full text-sm" /></label>{items.length > 0 && <button onClick={() => {
            if (window.confirm('Clear all saved wishes?')) clear();
          }} className="p-2 text-maroon" title="Clear wishlist"><FaTrash /></button>}</div></div>{items.length === 0 ? <div className="text-center py-24"><FaRegHeart className="mx-auto text-gold text-5xl" /><h2 className="font-berkshire text-3xl text-text-dark mt-5">Your Wish Vault Is Empty</h2><p className="text-text-soft mt-2">Tap the heart on events, services or cake designs to save them for later.</p><div className="flex justify-center gap-3 mt-6"><button onClick={() => navigate('/events')} className="btn-primary">Explore Events</button><button onClick={() => navigate('/services')} className="btn-outline">Browse Services</button></div></div> : <><div className="flex justify-between items-center my-5"><p className="text-sm text-text-soft">{items.length} saved wishes</p>{selected.length > 1 && <button onClick={() => toast.success(`Comparing ${selected.length} events`, {
            id: 'wishlist-compare'
          })} className="btn-outline">Compare Selected</button>}</div><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{items.map(item => <motion.article key={`${item.type}-${item.id}`} layout initial={{
            opacity: 0,
            y: 12
          }} animate={{
            opacity: 1,
            y: 0
          }} className="bg-white rounded-lg overflow-hidden border-2 border-maroon/15"><img src={item.image} alt="" className="w-full h-44 object-cover" /><div className="p-4"><div className="flex justify-between gap-3"><h2 className="font-berkshire text-xl text-text-dark">{item.title}</h2><button onClick={() => removeWithUndo(item)}><FaHeart className="text-maroon" /></button></div><p className="text-xs text-text-soft mt-2">{item.tradition || item.type} · {item.city || 'Pakistan'}</p><p className="text-sm text-maroon font-semibold mt-3">Starting Rs. {item.price?.toLocaleString?.() || '—'}</p><div className="grid grid-cols-2 gap-2 mt-4"><button onClick={() => navigate('/events')} className="btn-outline text-sm">View Details</button><button onClick={() => navigate('/events')} className="btn-primary text-sm">Choose Plan</button></div>{item.type === 'events' && <label className="flex gap-2 text-xs text-text-soft mt-3"><input type="checkbox" checked={selected.includes(item.id)} onChange={() => setSelected(current => current.includes(item.id) ? current.filter(id => id !== item.id) : current.length < 3 ? [...current, item.id] : current)} /> Compare</label>}</div></motion.article>)}</div></>}</section></div>;
}
