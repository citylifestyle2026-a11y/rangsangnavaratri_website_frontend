import axios from "axios";
import { clearCustomerToken, readCustomerToken } from "../redux/customerAuth/customerTokenStorage";

const customerApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 30000,
});

customerApi.interceptors.request.use((config) => {
  const token = readCustomerToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

customerApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearCustomerToken();
      localStorage.removeItem("customerProfile");
      if (!["/customer/login", "/customer/forgot-password", "/signup"].includes(window.location.pathname)) {
        window.location.href = "/customer/login";
      }
    }
    return Promise.reject(error);
  }
);

export default customerApi;
