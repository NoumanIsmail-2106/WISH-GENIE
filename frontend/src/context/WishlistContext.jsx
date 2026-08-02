import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { deleteWishlistItem, getWishlist, saveWishlistItem } from '../api/wishlistApi';
const WishlistContext = createContext(null);
const emptyWishlist = {
  events: [],
  services: [],
  cakes: []
};
export function WishlistProvider({
  children
}) {
  const [wishlist, setWishlist] = useState(() => {
    try {
      return {
        ...emptyWishlist,
        ...JSON.parse(localStorage.getItem('wishgenie_wishlist') || '{}')
      };
    } catch {
      return emptyWishlist;
    }
  });
  useEffect(() => localStorage.setItem('wishgenie_wishlist', JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => {
    if (!localStorage.getItem('wishgenie_access_token')) return;
    let active = true;
    getWishlist().then(response => {
      if (active) setWishlist({
        ...emptyWishlist,
        ...(response.data || {})
      });
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const updateWishlist = (type, item) => {
    if (!emptyWishlist[type]) return;
    const id = String(item._id || item.id);
    const wasSaved = wishlist[type].some(saved => String(saved.id) === id);
    setWishlist(current => ({
      ...current,
      [type]: wasSaved ? current[type].filter(saved => String(saved.id) !== id) : [{
        ...item,
        id,
        savedAt: Date.now()
      }, ...current[type]]
    }));
    if (!localStorage.getItem('wishgenie_access_token')) return;
    const request = wasSaved ? deleteWishlistItem(type, id) : saveWishlistItem(type, id, {
      ...item,
      id
    });
    request.catch(() => {
      setWishlist(current => ({
        ...current,
        [type]: wasSaved ? [{
          ...item,
          id,
          savedAt: Date.now()
        }, ...current[type]] : current[type].filter(saved => String(saved.id) !== id)
      }));
    });
  };
  const value = useMemo(() => ({
    wishlist,
    count: wishlist.events.length + wishlist.services.length + wishlist.cakes.length,
    isSaved: (type, id) => wishlist[type]?.some(item => String(item.id) === String(id)),
    toggle: updateWishlist,
    remove: (type, id) => updateWishlist(type, {
      id
    }),
    clear: () => setWishlist(emptyWishlist)
  }), [wishlist]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
export const useWishlist = () => useContext(WishlistContext);
