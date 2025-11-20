import React, { useState } from "react";
import { uploadAndCleanCSV } from "../services/donnees";

const ExcelUploader = () => {
  const [selectedPlatform, setSelectedPlatform] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const platforms = [
    { value: "Udemy", label: "Udemy" },
    { value: "LinkedIn Learning", label: "LinkedIn Learning" },
    { value: "Speexx", label: "Speexx" },
    { value: "Expleo Academy", label: "Expleo Academy" },
  ];

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
  
    const allowedExtensions = selectedPlatform === 'Speexx' || selectedPlatform === 'Expleo Academy'
      ? ['csv', 'xlsx']
      : ['csv'];
  
    const fileExt = file.name.split('.').pop().toLowerCase();
  
    if (!allowedExtensions.includes(fileExt)) {
      alert(`Format invalide. Formats acceptés pour ${selectedPlatform}: ${allowedExtensions.join(', ')}`);
      e.target.value = null;
      return;
    }
  
    setSelectedFile(file);  
  };
  
  // Validation des inputs avant upload
  const validateInputs = () => {
    if (!selectedPlatform) {
      setMessage({ type: "error", text: "Veuillez sélectionner une plateforme" });
      return false;
    }
    if (!selectedFile) {
      setMessage({ type: "error", text: "Veuillez sélectionner un fichier CSV" });
      return false;
    }
    return true;
  };

  // Fonction pour télécharger automatiquement le fichier nettoyé
  const downloadFile = (data, filename) => {
    const url = window.URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
  };

  // Upload et récupération du CSV nettoyé
  const handleUpload = async () => {
    if (!validateInputs()) return;

    setIsLoading(true);
    setMessage({ type: "info", text: "Traitement en cours..." });

    try {
        console.log(selectedFile.name)
      // Call the service function - it handles FormData creation internally
      const response = await uploadAndCleanCSV(selectedFile, selectedPlatform);
      console.log(response)
      // Créer le nom du fichier nettoyé
      const originalName = selectedFile.name;
      const cleanedFileName = originalName.replace(/\.csv$/, "_cleaned.csv");
      console.log('Downloading file:', cleanedFileName);

      // Télécharger automatiquement le fichier
      downloadFile(response.data, cleanedFileName);

      setMessage({
        type: "success",
        text: "Fichier nettoyé et téléchargé avec succès !",
      });

      // Reset form après succès
      setSelectedFile(null);
      setSelectedPlatform("");
      const fileInput = document.getElementById("fileInput");
      if (fileInput) fileInput.value = "";
      
    } catch (error) {
      console.error("Erreur lors du traitement:", error);
      
      setMessage({
        type: "error",
        text: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card shadow-sm">
            <div className="card-header bg-primary text-white">
              <h4 className="card-title mb-0">
                <i className="fas fa-file-csv me-2"></i>
                Nettoyeur de fichiers CSV
              </h4>
            </div>

            <div className="card-body">
              {/* Message d'état */}
              {message && (
                <div
                  className={`alert alert-${
                    message.type === "info"
                      ? "info"
                      : message.type === "success"
                      ? "success"
                      : "danger"
                  } alert-dismissible`}
                >
                  {message.text}
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setMessage(null)}
                  ></button>
                </div>
              )}

              <form>
                {/* Sélection de la plateforme */}
                <div className="mb-3">
                  <label htmlFor="platformSelect" className="form-label">
                    <strong>Plateforme cible</strong>
                  </label>
                  <select
                    id="platformSelect"
                    className="form-select"
                    value={selectedPlatform}
                    onChange={(e) => setSelectedPlatform(e.target.value)}
                    disabled={isLoading}
                  >
                    <option value="">-- Sélectionnez une plateforme --</option>
                    {platforms.map((platform) => (
                      <option key={platform.value} value={platform.value}>
                        {platform.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Upload de fichier CSV */}
                <div className="mb-4">
                  <label htmlFor="fileInput" className="form-label">
                    <strong>Fichier CSV</strong>
                  </label>
                  <input
                    type="file"
                    id="fileInput"
                    className="form-control"
                    accept=".csv,.xlsx"
                    onChange={handleFileChange}
                    disabled={isLoading}
                  />
                  <div className="form-text">Formats acceptés : .csv uniquement</div>
                </div>

                {/* Bouton d'import */}
                <div className="d-grid">
                  <button
                    type="button"
                    className={`btn btn-primary btn-lg ${
                      isLoading ? "btn-secondary" : ""
                    }`}
                    onClick={handleUpload}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Traitement en cours...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-upload me-2"></i>
                        Importer et nettoyer
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Informations sur le fichier sélectionné */}
              {selectedFile && (
                <div className="mt-3 p-3 bg-light rounded">
                  <h6>Fichier sélectionné :</h6>
                  <div className="d-flex align-items-center">
                    <i className="fas fa-file-csv text-success me-2"></i>
                    <span>
                      <strong>{selectedFile.name}</strong>
                    </span>
                    <span className="text-muted ms-2">
                      ({Math.round(selectedFile.size / 1024)} KB)
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExcelUploader;