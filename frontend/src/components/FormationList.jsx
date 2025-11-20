import { useState, useEffect } from 'react'
import { 
  FileText, 
  Upload, 
  Search, 
  Filter, 
  Eye, 
  Trash2, 
  PencilLine,
  ClipboardMinus,
  Download,
  Calendar,
  CheckCircle,
  XCircle, Circle,
  Edit,
  Star,
  Shield,
  User,
  MapPin,
  Users,
  Clock,
  UserCheck,
  X,
} from 'lucide-react';
import  formationApi  from '../services/FormationApi'
import { useAuth } from '../contexts/AuthContext';


function FormationList({ onEvaluate, onViewReport, onEdit }) {
  const { user } = useAuth();
  const [formations, setFormations] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeModal, setActiveModal] = useState(null);
  const [selectedFormation, setSelectedFormation] = useState(null);
  const [accessForm, setAccessForm] = useState({
    newUser: '',
    allowedUsers: []
  });
  const [message, setMessage] = useState(null);
  const [cabinetFilter, setCabinetFilter] = useState('all');
  const [filteredFormations, setFilteredFormations] = useState([]);
  
  useEffect(() => {
    fetchFormations()
  }, [])

  const fetchFormations = async () => {
    try {
      const data = await formationApi.getFormationsForUser(user)
      setFormations(data.data)
      setFilteredFormations(data.data)
    } catch (error) {
      console.error('Erreur lors du chargement des formations:', error)
    } finally {
      setLoading(false)
    }
  }
  // Filter by cabinet whenever cabinetFilter or formations change
  useEffect(() => {
    if (cabinetFilter === 'all') {
      setFilteredFormations(formations)
    } else {
      setFilteredFormations(formations.filter(f => f.cabinet === cabinetFilter))
    }
  }, [cabinetFilter, formations])

  const handleCabinetChange = (e) => {
    setCabinetFilter(e.target.value)
  }

  const handleDelete = async (formation) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer la formation "${formation.theme}" ?`)) {
      try {
        await formationApi.deleteFormation(formation.id)
        fetchFormations() // Recharger la liste
      } catch (error) {
        alert('Erreur lors de la suppression de la formation.')
      }
    }
  }

  const handleAccessControl = async (formation) => {
    try {
      setSelectedFormation(formation);
      setLoading(true);
      
      // Charger les utilisateurs autorisés depuis l'API
      const allowedUsers = await formationApi.getAuthorizedUsers(formation.id);
      
      setAccessForm({
        newUser: '',
        allowedUsers: allowedUsers || []
      });
      setActiveModal('access');
    } catch (error) {
      console.error('Erreur lors du chargement des utilisateurs autorisés:', error);
      setMessage({
        text: 'Erreur lors du chargement des utilisateurs autorisés',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  }

  const addUserToAccess = () => {
    const email = accessForm.newUser.trim();
    if (email && !accessForm.allowedUsers.includes(email)) {
      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (emailRegex.test(email)) {
        setAccessForm(prev => ({
          ...prev,
          allowedUsers: [...prev.allowedUsers, email],
          newUser: ''
        }));
      } else {
        alert('Veuillez entrer une adresse email valide.');
      }
    } else if (accessForm.allowedUsers.includes(email)) {
      alert('Cet utilisateur est déjà autorisé.');
    }
  }

  const removeUserFromAccess = async (userEmail) => {
    try {
      // Appel API pour supprimer l'email
      const result = await formationApi.deleteAuthorizedEmail(selectedFormation.id, userEmail);
      console.log("result",result)
  
      if (result.success) {
        // Mise à jour locale seulement si la suppression a réussi
        setAccessForm(prev => ({
          ...prev,
          allowedUsers: prev.allowedUsers.filter(user => user !== userEmail)
        }));
      } else {
        alert(result.message || "Impossible de supprimer cet utilisateur");
      }
    } catch (err) {
      console.error("Erreur lors de la suppression de l'utilisateur :", err);
      alert("Erreur serveur, veuillez réessayer");
    }
  };
  
  const saveAccessControl = async () => {
    try {
      if (!selectedFormation) return;
      if (!Array.isArray(accessForm.allowedUsers)) {
        setMessage({
          text: "Erreur: format de données invalide",
          type: "error"
        });
        return;
      }
      // Envoyer tous les emails en une seule fois
      const response = await formationApi.updateFormationAccess(
        selectedFormation.id, 
        accessForm.allowedUsers
      );
      
      // Mettre à jour l'état local
      setFormations(prevFormations =>
        prevFormations.map(f =>
          f.id === selectedFormation.id
            ? { ...f, allowedUsers: [...accessForm.allowedUsers] }
            : f
        )
      );
      
      setMessage({
        text: "Les autorisations d'accès ont été mises à jour avec succès",
        type: "success"
      });
      
      closeModal();
    } catch (error) {
      console.error("Erreur lors de la sauvegarde des accès:", error);
      setMessage({
        text: error.response?.data?.error || "Erreur lors de la mise à jour des accès",
        type: "error"
      });
    }
  };
 
  

  const closeModal = () => {
    setActiveModal(null);
    setSelectedFormation(null);
    setAccessForm({
      newUser: '',
      allowedUsers: []
    });
  }
  

  
  
  return (
    <div className="card shadow">
      {/* Cabinet Filter */}
      <div className="d-flex align-items-center gap-2 p-3">
        <label htmlFor="cabinetFilter" className="mb-0">Filtrer par cabinet :</label>
        <select
          id="cabinetFilter"
          value={cabinetFilter}
          onChange={handleCabinetChange}
          className="form-select w-auto"
        >
          <option value="all">Tous</option>
          {Array.from(new Set(formations.map(f => f.cabinet).filter(Boolean))).map((cabinet, idx) => (
            <option key={idx} value={cabinet}>{cabinet}</option>
          ))}
        </select>
      </div>
      <div className="d-flex flex-column gap-3">
        {filteredFormations.map(formation => (
          <div key={formation.id} className="card shadow-sm border-0">
            <div className="card-body">
              <div className="row align-items-center">
                <div className="col-lg-8">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <h5 className="card-title fw-semibold text-dark mb-2">{formation.theme}</h5>
                    </div>
                  </div>
                        
                  <div className="row g-2 text-muted small">
                    <div className="col-md-6 col-lg-4">
                      <div className="d-flex align-items-center gap-2">
                        <Calendar size={16} className="text-primary" />
                        <span>{new Date(formation.date_formation).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                    <div className="col-md-6 col-lg-4">
                      <div className="d-flex align-items-center gap-2">
                        <User size={16} className="text-success" />
                        <span>{formation.formateur}</span>
                      </div>
                    </div>
                    <div className="col-md-6 col-lg-4">
                      <div className="d-flex align-items-center gap-2">
                        <MapPin size={16} className="text-danger" />
                        <span className="text-truncate">{formation.lieu}</span>
                      </div>
                    </div>
                    <div className="col-md-6 col-lg-4">
                      <div className="d-flex align-items-center gap-2">
                        <Users size={16} className="text-info" />
                        <span>{formation.nombre_personnes} participants</span>
                      </div>
                    </div>
                    <div className="col-md-6 col-lg-4">
                      <div className="d-flex align-items-center gap-2">
                        <Clock size={16} className="text-warning" />
                        <span>{formation.duree_jour}j {formation.duree_heure}h</span>
                      </div>
                    </div>
                    <div className="col-md-6 col-lg-4">
                      <div className="d-flex align-items-center gap-2">
                        <UserCheck size={16} className="text-secondary" />
                        <span>Créé par {formation.createdBy}</span>
                      </div>
                    </div>
                  </div>
                </div>
                      
                <div className="col-lg-4">
                  <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
                    <button
                      onClick={() => onEdit(formation)}
                      className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                      title="Modifier"
                          >
                            <Edit size={16} />
                            <span className="d-none d-sm-inline">Modifier</span>
                          </button>
                    <button
                      onClick={() => onEvaluate(formation)}
                      className="btn btn-outline-success btn-sm d-flex align-items-center gap-1"
                      title="Évaluer"
                          >
                            <Star size={16} />
                            <span className="d-none d-sm-inline">Évaluer</span>
                          </button>
                    <button
                      onClick={() => user.role === 'admin' && handleAccessControl(formation)}
                      className="btn btn-outline-info btn-sm d-flex align-items-center gap-1"
                      title="Gérer les accès"
                          >
                            <Shield size={16} />
                            <span className="d-none d-sm-inline">Accès</span>
                          </button>
                    <button
                      onClick={() => handleDelete(formation)}
                      className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
                      title="Supprimer"
                          >
                            <Trash2 size={16} />
                            <span className="d-none d-sm-inline">Supprimer</span>
                          </button>
                    <button
                      onClick={() => onViewReport(formation)}
                      className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
                      title="Report"
                          >
                            <ClipboardMinus size={16} />
                            <span className="d-none d-sm-inline">Rapport</span>
                          </button>
                          
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Access Control Modal */}
      {activeModal === 'access' && (
        <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  Gérer les accès - {selectedFormation?.theme}
                </h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Ajouter un utilisateur</label>
                  <div className="input-group">
                    <input
                      type="email"
                      className="form-control"
                      value={accessForm.newUser}
                          onChange={(e) => setAccessForm(prev => ({ ...prev, newUser: e.target.value }))}
                          placeholder="email@exemple.com"
                          onKeyPress={(e) => e.key === 'Enter' && addUserToAccess()}
                        />
                        <button
                          className="btn btn-primary"
                          type="button"
                          onClick={addUserToAccess}
                        >
                          Ajouter
                        </button>
                  </div>
                </div>
                <div>
                  <label className="form-label">
                    Utilisateurs autorisés ({accessForm.allowedUsers.length})
                  </label>
                  <div style={{maxHeight: '300px', overflowY: 'auto'}}>
                    <div className="d-flex flex-column gap-2">
                      {accessForm.allowedUsers.map((user, index) => (
                        <div key={index} className="d-flex justify-content-between align-items-center p-3 bg-light rounded">
                          <span className="text-dark">{user}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => removeUserFromAccess(user)}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                      {accessForm.allowedUsers.length === 0 && (
                            <p className="text-muted text-center py-4">Aucun utilisateur autorisé</p>
                          )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Annuler
                </button>
                <button type="button" className="btn btn-primary" onClick={saveAccessControl}>
                      Sauvegarder
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
    </div>
  )
}

export default FormationList