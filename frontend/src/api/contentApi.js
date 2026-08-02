import client from "./client";

export const getSiteContent = key => client.get(`/content/${key}`);

export const searchCatalog = params =>
  client.get("/search", {
    params,
  });
