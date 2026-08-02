import client from "./client";
export const adminOverview = () => client.get("/admin/dashboard");
export const adminUsers = params => client.get("/admin/users", {
  params
});
export const adminUserDetails = id => client.get(`/admin/users/${id}`);
export const updateAdminUser = (id, data) => client.patch(`/admin/users/${id}`, data);
export const adminPlans = params => client.get("/admin/plans", {
  params
});
export const adminPlanDetails = id => client.get(`/admin/plans/${id}`);
export const updateAdminPlan = (id, data) => client.patch(`/admin/plans/${id}`, data);
export const adminBookings = params => client.get("/admin/bookings", {
  params
});
export const adminBookingDetails = id => client.get(`/admin/bookings/${id}`);
export const updateAdminBooking = (id, data) => client.patch(`/admin/bookings/${id}`, data);
export const cancelAdminBooking = id => client.patch(`/admin/bookings/${id}/cancel`);
export const adminMessages = params => client.get("/admin/messages", {
  params
});
export const updateAdminMessage = (id, data) => client.patch(`/admin/messages/${id}`, data);
export const deleteAdminMessage = id => client.delete(`/admin/messages/${id}`);
export const adminReviews = params => client.get("/admin/reviews", {
  params
});
export const updateAdminReview = (id, data) => client.patch(`/admin/reviews/${id}`, data);
export const deleteAdminReviewReply = id => client.delete(`/admin/reviews/${id}/reply`);
export const toggleAdminReviewLike = id => client.post(`/admin/reviews/${id}/admin-like`);
export const createResource = (resource, data) => client.post(`/${resource}`, data);
export const updateResource = (resource, id, data) => client.patch(`/${resource}/${id}`, data);
export const deleteResource = (resource, id) => client.delete(`/${resource}/${id}`);
