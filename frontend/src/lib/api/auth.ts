import axiosInstance from './axios-instance';

const authApi = {
  refreshToken: async () => {
    return axiosInstance.post('/auth/refresh');
  },
};

export default authApi;

