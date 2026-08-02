import client from "./client";
export const listEvents = params => client.get("/events", {
  params
});
export const listGallery = params => client.get("/gallery", {
  params
});
export const listServices = params => client.get("/services", {
  params
});
export const listCakes = params => client.get("/cakes", {
  params
});
export const listReviews = params => client.get("/reviews", {
  params
});
export const listMyReviews = () => client.get("/reviews/my");
export const listPlannerSuggestions = params => client.get("/planner-suggestions", {
  params
});
