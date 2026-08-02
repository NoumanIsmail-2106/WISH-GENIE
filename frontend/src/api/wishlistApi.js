import client from "./client";
export const getWishlist = () => client.get("/wishlist");
export const saveWishlistItem = (type, itemId, metadata) => client.post("/wishlist", {
  type,
  itemId: String(itemId),
  metadata
});
export const deleteWishlistItem = (type, itemId) => client.delete(`/wishlist/${type}/${encodeURIComponent(String(itemId))}`);
