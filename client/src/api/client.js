import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('opsboard_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extracts a human-readable error message and optional field errors from an Axios error.
 */
export function parseApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const responseData = error?.response?.data;
  if (responseData) {
    return {
      message: responseData.message || fallbackMessage,
      details: responseData.details || null,
      status: error.response.status,
    };
  }
  return {
    message: error?.message || fallbackMessage,
    details: null,
    status: 0,
  };
}
