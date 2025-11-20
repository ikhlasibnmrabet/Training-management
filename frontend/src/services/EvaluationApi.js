import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";


const getQuestions = async (type_formulaire) => {
  console.log('Appel API getQuestions avec type_formulaire =', type_formulaire, '| type JS :', typeof type_formulaire);
  
  const res = await axios.get(`${API_BASE}/questions`, { 
    params: { type_formulaire },
    withCredentials: true
  });

  console.log(res.data);
  return res.data;
};

  

const getFormationEvaluations = async (formationId) => {
  const res = await axios.get(`${API_BASE}/formations/${formationId}/evaluations`,{
    withCredentials: true
  });
  return res.data;
};

const getEvaluation = async (evaluationId) => {
  const res = await axios.get(`${API_BASE}/evaluations/${evaluationId}`,{
    withCredentials: true
  });
  return res.data;
};


const createEmploye = async (employeData) => {
  console.log('Appel API createEmploye avec employeData =', employeData);
  const res = await axios.post(`${API_BASE}/employes`, employeData,{
    withCredentials: true
  });
  console.log(res.data)
  return res.data;
  
};

const createEvaluation = async (formationId,evaluationData) => {
  const res = await axios.post(`${API_BASE}/formations/${formationId}/evaluations`, evaluationData,{
    withCredentials: true
  });
  return res.data;
};

const updateEvaluation = async (evaluationId, evaluationData) => {
    console.log("🔄 Envoi de la mise à jour pour l'évaluation", evaluationId, evaluationData);
  const res = await axios.put(`${API_BASE}/evaluations/${evaluationId}`, evaluationData,{
    withCredentials: true
  });
  return res.data;
};

const deleteEvaluation = async (evaluationId) => {
  const res = await axios.delete(`${API_BASE}/evaluations/${evaluationId}`,{
    withCredentials: true
  });
  return res.data;
};

export default {
  getQuestions,
  getFormationEvaluations,
  getEvaluation,
  createEmploye,
  createEvaluation,
  updateEvaluation,
  deleteEvaluation
};
