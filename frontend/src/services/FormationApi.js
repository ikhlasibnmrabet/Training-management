import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const insertFormation = async (data) => {
  console.log(data)
  const res = await axios.post(`${API_BASE}/formations`, data,{
    withCredentials: true
  });
  console.log('Réponse API createFormation:', res.data); // Ajoute ce log
  return res.data;
};

const updateFormation = async (id, data) => {
  const res = await axios.put(`${API_BASE}/formations/${id}`, data,{
    withCredentials: true
  });
  console.log(res.data)
  return res.data;
};
const getAllFormations = async () => {
  const res = await axios.get(`${API_BASE}/formations`,{
    withCredentials: true
  });
  return res.data;
};

const deleteFormation = async (id) => {
  const res = await axios.delete(`${API_BASE}/formations/${id}`,{
    withCredentials: true
  });
  return res.data;
};

const getFormationReport = async (id) => {
  try {
    const res = await axios.get(`${API_BASE}/report/${id}`,{
      withCredentials: true
    }); // endpoint correct
    console.log(res.data)
    return res.data;  // retourne les données, pas de setReportData ici
  } catch (error) {
    console.error("Erreur API:", error);
    throw error;
  }
};



const getAuthorizedUsers = async (formationId) => {
  try {
    const res = await axios.get(
      `${API_BASE}/formations/${formationId}/authorized`,
      { withCredentials: true }
    );
    return res.data;
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs autorisés:", error);
    throw error;
  }
};
const updateFormationAccess = async (formationId, emails) => {
  try {
    const res = await axios.post(
      `${API_BASE}/formations/${formationId}/authorized`,
      { emails },
      { withCredentials: true }
    );
    return res.data;
  } catch (error) {
    console.error("Error in updateFormationAccess:", error.message);
    throw error;
  }
};

// ✅ Ajouter un email autorisé à une formation
const addAuthorizedEmail = async (formationId, email) => {
  try {
    // D'abord, récupérer la liste actuelle
    const currentEmails = await getAuthorizedUsers(formationId);
    
    // Ajouter le nouvel email à la liste
    const updatedEmails = [...currentEmails];
    if (!updatedEmails.includes(email)) {
      updatedEmails.push(email);
    }
    
    // Utiliser la route /authorize existante pour mettre à jour
    const res = await axios.post(
      `${API_BASE}/formations/${formationId}/authorize`,
      { emails: updatedEmails },
      { withCredentials: true }
    );
    return res.data;
  } catch (error) {
    console.error("Erreur lors de l'ajout de l'email autorisé:", error);
    throw error;
  }
};
// ✅ Récupérer tous les utilisateurs (nom, prénom, email)
const getAllUsers = async () => {
  try {
    const res = await axios.get(`${API_BASE}/users`, {
      withCredentials: true,
    });
    return res.data; // Contient un tableau [{ nom, prenom, email }]
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error);
    throw error;
  }
};
export async function deleteAuthorizedEmail(formationId, email) {
  try {
    const response = await axios.delete(`${API_BASE}/formations/${formationId}/authorized`, {
      data: { email },  // This is correct for sending data in DELETE request
      withCredentials: true 
    });
    return response.data;
  } catch (error) {
    console.error("Erreur API deleteAuthorizedEmail:", error);
    throw error;
  }
}
export async function getFormationsForUser(user) {
  try {
    const res = await axios.get(`${API_BASE}/formations/my-formations`, {
      withCredentials: true,
      params: { email: user.email } // <-- use params instead of data
    });
    return res.data;
  } catch (error) {
    console.error("Erreur lors de la récupération des formations:", error);
    throw error;  
  }
}
//SUPP USER
export async function deleteUser(id){
  try {
    const response = await axios.delete(`${API_BASE}/users/${id}`, {
      withCredentials: true 
    });
    return response.data;
  } catch (error) {
    console.error("Erreur API deleteUser:", error);
    throw error;
  }
}
export default {
  insertFormation,
  updateFormation,
  getAllFormations,
  deleteFormation,
  getFormationReport,
  getAuthorizedUsers,
  deleteAuthorizedEmail,
  updateFormationAccess,
  addAuthorizedEmail,
  getAllUsers,
  getFormationsForUser,
  deleteUser
};
