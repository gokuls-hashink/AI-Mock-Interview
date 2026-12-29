
import axios from "axios";

const axiosInstance = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api",

  // Do not set a global Content-Type.
  // Axios handles JSON requests automatically.
  // FormData requests need the browser to set multipart boundaries.

  timeout: 120000,
});

axiosInstance.interceptors.response.use(
  (response) => response,

  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Something went wrong while communicating with the server.";

    console.error("API Error:", message);

    return Promise.reject(error);
  }
);

export default axiosInstance;
