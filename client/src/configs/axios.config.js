import axios from "axios";
import useUserStore from "../stores/userStore";

const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
  withCredentials: true
});

api.interceptors.request.use(
  (config) => {
    const { token } = useUserStore.getState();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    console.log('error', error.config)
    // access token หมดอายุ
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const res = await api.get("auth/refresh-token")
        const newToken = res.data.newToken
        useUserStore.setState({
          token: newToken,
        })
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (error) {
        useUserStore.setState({
          user: null,
          token: null,
        })
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
