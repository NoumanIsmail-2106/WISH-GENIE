import client from "./client";

export const listGeneratedCakeDesigns = params => client.get("/cake-designs", {
  params
});

export const generateCakeDesign = data => client.post("/cake-designs/generate", data);

export const selectCakeDesign = (id, data) => client.post(`/cake-designs/${id}/select`, data);
