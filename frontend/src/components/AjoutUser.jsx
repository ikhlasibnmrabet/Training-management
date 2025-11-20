import { useState, useEffect } from 'react';
import axios from 'axios';
import formationApi from '../services/FormationApi';

export default function AddUser() {
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    motdepasse: '',
    role: 'user'
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);

  // Load users on mount
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const data = await formationApi.getAllUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
      setMessage({
        text: 'Erreur lors du chargement des utilisateurs',
        type: 'error'
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    try {
      const res = await axios.post('http://localhost:3000/api/users', form, {
        withCredentials: true
      });

      setMessage({
        text: `Utilisateur créé avec succès ! ID: ${res.data.id}`,
        type: 'success'
      });

      setForm({
        nom: '',
        prenom: '',
        email: '',
        motdepasse: '',
        role: 'user'
      });

      fetchUsers();
    } catch (err) {
      console.error(err);
      setMessage({
        text: err.response?.data?.error || "Erreur lors de la création de l'utilisateur",
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Open modal to confirm delete
  const confirmDeleteUser = (user) => {
    if (user.role === 'admin') {
      setMessage({
        text: "Vous ne pouvez pas supprimer un administrateur !",
        type: 'error'
      });
      return;
    }

    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  // Delete user when confirmed
  const handleConfirmDelete = async () => {
    if (!userToDelete) return;

    try {
      await formationApi.deleteUser(userToDelete.id);

      setMessage({
        text: 'Utilisateur supprimé avec succès',
        type: 'success'
      });

      fetchUsers();
    } catch (err) {
      console.error(err);
      setMessage({
        text: err.response?.data?.error || "Erreur lors de la suppression de l'utilisateur",
        type: 'error'
      });
    } finally {
      setShowDeleteModal(false);
      setUserToDelete(null);
    }
  };

  return (
    <div className="container mt-4">
      <div className="row">
        {/* Formulaire d'ajout */}
        <div className="col-md-6 mb-4">
          <div className="card">
            <div className="card-header bg-primary text-white">
              <h2 className="h4 mb-0">Ajouter un utilisateur</h2>
            </div>
            <div className="card-body">
              {message.text && (
                <div className={`alert alert-${message.type === 'error' ? 'danger' : 'success'}`}>
                  {message.text}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="nom" className="form-label">Nom</label>
                  <input
                    type="text"
                    id="nom"
                    name="nom"
                    className="form-control"
                    value={form.nom}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="prenom" className="form-label">Prénom</label>
                  <input
                    type="text"
                    id="prenom"
                    name="prenom"
                    className="form-control"
                    value={form.prenom}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="form-control"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="motdepasse" className="form-label">Mot de passe</label>
                  <input
                    type="password"
                    id="motdepasse"
                    name="motdepasse"
                    className="form-control"
                    value={form.motdepasse}
                    onChange={handleChange}
                    required
                    minLength="6"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="role" className="form-label">Rôle</label>
                  <select
                    id="role"
                    name="role"
                    className="form-select"
                    value={form.role}
                    onChange={handleChange}
                  >
                    <option value="user">Utilisateur</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>

                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setForm({ nom: '', prenom: '', email: '', motdepasse: '', role: 'user' })}
                    disabled={loading}
                  >
                    Réinitialiser
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Création...
                      </>
                    ) : "Créer l'utilisateur"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Liste des utilisateurs */}
        <div className="col-md-6">
          <div className="card">
            <div className="card-header bg-secondary text-white">
              <h3 className="h5 mb-0">Liste des utilisateurs ({users.length})</h3>
            </div>
            <div className="card-body">
              {loadingUsers ? (
                <div className="text-center my-3">
                  <div className="spinner-border text-primary" role="status"></div>
                  <p className="mt-2">Chargement des utilisateurs...</p>
                </div>
              ) : users.length === 0 ? (
                <p className="text-muted text-center">Aucun utilisateur trouvé.</p>
              ) : (
                <div className="table-responsive" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                  <table className="table table-striped table-sm">
                    <thead className="table-dark sticky-top">
                      <tr>
                        <th>ID</th>
                        <th>Nom</th>
                        <th>Prénom</th>
                        <th>Email</th>
                        <th>Rôle</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => (
                        <tr key={user.id}>
                          <td>{user.id}</td>
                          <td>{user.nom}</td>
                          <td>{user.prenom}</td>
                          <td>{user.email}</td>
                          <td>
                            <span className={`badge ${user.role === 'admin' ? 'bg-danger' : 'bg-success'}`}>
                              {user.role === 'admin' ? 'Admin' : 'User'}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn btn-sm btn-danger"
                              disabled={user.role === 'admin'}
                              onClick={() => confirmDeleteUser(user)}
                            >
                              Supprimer
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirmer la suppression</h5>
                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p>Êtes-vous sûr de vouloir supprimer l'utilisateur <strong>{userToDelete?.nom} {userToDelete?.prenom}</strong> ?</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Annuler</button>
                <button className="btn btn-danger" onClick={handleConfirmDelete}>Supprimer</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
