import { useState } from 'react'
import formationApi from '../services/FormationApi'

function FormationForm({ formation, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    date_formation: formation?.date_formation
      ? formation.date_formation.slice(0, 10)
      : '',
    formateur: formation?.formateur || '',
    theme: formation?.theme || '',
    lieu: formation?.lieu || '',
    nombre_personnes: formation?.nombre_personnes || '',
    cabinet: formation?.cabinet || '',
    type_formulaire: formation?.type_formulaire ?? 0,
  })
  

  const [durationType, setDurationType] = useState(
    formation?.duree_heure > 0 ? 'heure' : 'jour'
  )
  const [durationValue, setDurationValue] = useState(
    formation?.duree_heure > 0 ? formation.duree_heure : formation?.duree_jour || 0
  )

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const isEditing = !!formation

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const finalData = {
      ...formData,
      duree_jour: durationType === 'jour' ? durationValue : 0,
      duree_heure: durationType === 'heure' ? durationValue : 0,
      nombre_personnes: parseInt(formData.nombre_personnes)
    }

    try {
      if (isEditing) {
        await formationApi.updateFormation(formation.id, finalData);
        setMessage('Formation modifiée avec succès!')
      } else {
        await formationApi.insertFormation(finalData);
        setMessage('Formation créée avec succès!')
      }
      
      setTimeout(() => {
        onSuccess()
      }, 1500)
    } catch (error) {
      setMessage(`Erreur lors de ${isEditing ? 'la modification' : 'la création'} de la formation.`)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: (name === 'type_formulaire') ? Number(value) : value
    });
  }

  return (
    <div className="card shadow">
      <div className="card-body">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>{isEditing ? 'Modifier la Formation' : 'Créer une Nouvelle Formation'}</h2>
        {onCancel && (
          <button onClick={onCancel} className="btn btn-secondary">
            ← Retour
          </button>
        )}
      </div>
      
      {message && (
        <div className={`alert ${message.includes('succès') ? 'alert-success' : 'alert-danger'}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6 mb-3">
            <label htmlFor="date_formation" className="form-label">Date de formation</label>
            <input
              type="date"
              id="date_formation"
              name="date_formation"
              value={formData.date_formation}
              onChange={handleChange}
              className="form-control"
              required
            />
          </div>

          <div className="col-md-6 mb-3">
            <label htmlFor="formateur" className="form-label">Formateur</label>
            <input
              type="text"
              id="formateur"
              name="formateur"
              value={formData.formateur}
              onChange={handleChange}
              className="form-control"
              placeholder="Nom du formateur"
              required
            />
          </div>

          <div className="col-md-6 mb-3">
            <label htmlFor="theme" className="form-label">Thème</label>
            <input
              type="text"
              id="theme"
              name="theme"
              value={formData.theme}
              onChange={handleChange}
              className="form-control"
              placeholder="Thème de la formation"
              required
            />
          </div>

          <div className="col-md-6 mb-3">
            <label htmlFor="lieu" className="form-label">Lieu</label>
            <input
              type="text"
              id="lieu"
              name="lieu"
              value={formData.lieu}
              onChange={handleChange}
              className="form-control"
              placeholder="Lieu de la formation"
              required
            />
          </div>

          <div className="col-md-6 mb-3">
            <label htmlFor="nombre_personnes" className="form-label">Nombre de personnes</label>
            <input
              type="number"
              id="nombre_personnes"
              name="nombre_personnes"
              value={formData.nombre_personnes}
              onChange={handleChange}
              className="form-control"
              min="1"
              required
            />
          </div>

          <div className="col-md-6 mb-3">
            <label className="form-label">Durée</label>
            <div className="d-flex gap-2 align-items-center">
              <select
                value={durationType}
                onChange={(e) => setDurationType(e.target.value)}
                className="form-select"
              >
                <option value="jour">Jour(s)</option>
                <option value="heure">Heure(s)</option>
              </select>

              <input
                type="number"
                value={durationValue}
                onChange={(e) => setDurationValue(parseInt(e.target.value))}
                className="form-control"
                min="0"
                required
              />
            </div>
          </div>

          <div className="col-md-6 mb-3">
            <label htmlFor="cabinet" className="form-label">Cabinet</label>
            <input
              type="text"
              id="cabinet"
              name="cabinet"
              value={formData.cabinet}
              onChange={handleChange}
              className="form-control"
              placeholder="Nom du cabinet"
            />
          </div>

          <label htmlFor="type_formulaire" className="form-label">Type de formulaire:</label>
          <div className="col-md-6 mb-3">
            <input
              type="radio"
              id="type_formulaire_0"
              name="type_formulaire"
              value="0"
              checked={formData.type_formulaire === 0}
              onChange={handleChange}
              className="form-check-input"
              required
            />
            <label htmlFor="type_formulaire_0" className="form-check-label">Contrat Spécial</label>
          </div>

          <div className="col-md-6 mb-3">
            <input
              type="radio"
              id="type_formulaire_1"
              name="type_formulaire"
              value="1"
              checked={formData.type_formulaire === 1}
              onChange={handleChange}
              className="form-check-input"
              required
            />
            <label htmlFor="type_formulaire_1" className="form-check-label">Contrat normal</label>
          </div>
        </div>

        <div className="d-flex gap-2">
          <button 
            type="submit" 
            className="btn btn-custom-primary"
            disabled={loading}
          >
            {loading ? 
              (isEditing ? 'Modification...' : 'Création...') : 
              (isEditing ? '✅ Modifier la Formation' : '✅ Créer la Formation')
            }
          </button>
          {onCancel && (
            <button 
              type="button" 
              onClick={onCancel}
              className="btn btn-secondary"
            >
              Annuler
            </button>
          )}
        </div>
      </form>
    </div>
    </div>
  )
}

export default FormationForm
