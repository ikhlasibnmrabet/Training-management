import axios from 'axios';
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";


const getFormationsCount = async () => {
  const res = await axios.get(`${API_BASE}/stats/formations-count`,{
    withCredentials: true,
  });
  return res.data.total;
};

const getTotalParticipants = async () => {
  const res = await axios.get(`${API_BASE}/stats/total-participants`, {
    withCredentials: true,
  });
  return res.data.total;
};

const getReponses = async () => {
  const res = await axios.get(`${API_BASE}/stats/reponses`, {
    withCredentials: true,
  });
  return res.data;
}

export default {
  getFormationsCount,
  getTotalParticipants,
  getReponses
};
