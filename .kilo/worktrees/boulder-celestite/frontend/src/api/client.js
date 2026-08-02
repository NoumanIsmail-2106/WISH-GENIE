import axios from "axios";
const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const client = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json"
  }
});
let refreshRequest;
const clearSession = () => {
  localStorage.removeItem("wishgenie_access_token");
  localStorage.removeItem("wishgenie_refresh_token");
  localStorage.removeItem("wishgenie_user");
  localStorage.removeItem("wishgenie_wishlist");
};
const isPublicAuthRequest = url => ["/auth/login", "/auth/register", "/auth/refresh"].includes(url);
const refreshSession = async () => {
  const refreshToken = localStorage.getItem("wishgenie_refresh_token");
  if (!refreshToken) throw new Error("No refresh token is available");
  if (!refreshRequest) {
    refreshRequest = axios.post(`${baseURL}/auth/refresh`, { refreshToken }).then(response => response.data.data).finally(() => {
      refreshRequest = undefined;
    });
  }
  const session = await refreshRequest;
  localStorage.setItem("wishgenie_access_token", session.accessToken);
  localStorage.setItem("wishgenie_refresh_token", session.refreshToken);
  localStorage.setItem("wishgenie_user", JSON.stringify({ ...session.user, isLoggedIn: true }));
  return session.accessToken;
};
client.interceptors.request.use(config => {
  const token = localStorage.getItem("wishgenie_access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
client.interceptors.response.use(response => response.data, async error => {
  const originalRequest = error.config;
  if (!error.response && (error.code === "ERR_NETWORK" || error.message === "Network Error")) {
    return Promise.reject({
      success: false,
      message: "Could not reach the WishGenie API. Please make sure the backend is running and refresh the page.",
      errors: []
    });
  }
  if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isPublicAuthRequest(originalRequest.url)) {
    originalRequest._retry = true;
    try {
      const accessToken = await refreshSession();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return client(originalRequest);
    } catch {
      clearSession();
      if (window.location.pathname !== "/login") window.location.assign("/login?session=expired");
    }
  }
  return Promise.reject(error.response?.data || error);
});
export default client;
