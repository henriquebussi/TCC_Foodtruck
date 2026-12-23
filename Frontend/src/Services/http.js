import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 20000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config.url !== "/login" &&
      localStorage.getItem("token")
    ) {
      for (const key of ["token", "tipo_funcionario", "nome"]) localStorage.removeItem(key);
      window.location.replace("/login");
    }
    return Promise.reject(error);
  },
);

export default http;
