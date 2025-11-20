import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// Fonction pour uploader et nettoyer le CSV
// Function to upload and clean CSV
export const uploadAndCleanCSV = async (file, platform) => {
    console.log('Appel API uploadAndCleanCSV avec platform =', platform, '| file:', file.name);
    
    try {
      // Create FormData object
      const formData = new FormData();
      formData.append('csvFile', file);
      formData.append('platform', platform);
  
      // Make the API call
      const response = await axios.post(`${API_BASE}/csv/clean`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        responseType: 'blob', // Important for file download
        withCredentials: true,
        timeout: 30000, // 30 second timeout
      });
  
      console.log('CSV cleaning successful');
      return response;
  
    } catch (error) {
      console.error('Erreur lors du nettoyage CSV:', error);
      
      // Enhanced error handling
      if (error.response) {
        // Server responded with an error
        const status = error.response.status;
        let message = 'Erreur lors du traitement du fichier';
        
        if (status === 400) {
          // Try to get error message from response
          if (error.response.data instanceof Blob) {
            const text = await error.response.data.text();
            try {
              const errorData = JSON.parse(text);
              message = errorData.message || message;
            } catch {
              message = 'Données invalides dans le fichier';
            }
          } else if (error.response.data?.message) {
            message = error.response.data.message;
          }
        } else if (status === 401) {
          message = 'Non autorisé - Veuillez vous connecter';
        } else if (status === 413) {
          message = 'Fichier trop volumineux (limite: 10MB)';
        } else if (status === 500) {
          message = 'Erreur du serveur - Veuillez réessayer plus tard';
        }
        
        throw new Error(message);
      } else if (error.request) {
        // Network error
        throw new Error('Impossible de contacter le serveur. Vérifiez votre connexion.');
      } else {
        // Other error
        throw new Error(error.message || 'Erreur inconnue lors du traitement');
      }
    }
  };
  
  // Function to get supported platforms
  export const getSupportedPlatforms = async () => {
    console.log('Appel API getSupportedPlatforms');
    
    try {
      const response = await axios.get(`${API_BASE}/csv/platforms`, {
        withCredentials: true
      });
      
      console.log('Platforms retrieved:', response.data);
      return response.data;
      
    } catch (error) {
      console.error('Erreur lors de la récupération des plateformes:', error);
      throw new Error('Impossible de récupérer la liste des plateformes');
    }
  };