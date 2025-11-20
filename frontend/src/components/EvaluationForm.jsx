import { useState, useEffect } from 'react'
import  EvaluationApi  from '../services/EvaluationApi'
import { PencilLine,Trash2,Eye } from 'lucide-react'


function EvaluationForm({ formation, evaluation, onSuccess, onCancel, onEdit }) {
  const [questions, setQuestions] = useState([])
  const [existingEvaluations, setExistingEvaluations] = useState([])
  const [employeData, setEmployeData] = useState({
    nom: evaluation?.employe?.nom || '',
    prenom: evaluation?.employe?.prenom || ''
  })
  useEffect(() => {
    if (evaluation?.employe) {
      setEmployeData({
        nom: evaluation.employe.nom || '',
        prenom: evaluation.employe.prenom || ''
      })
    }
  }, [evaluation])
  const [responses, setResponses] = useState({})
  const [commentaire, setCommentaire] = useState(evaluation?.commentaire || '')
  const [loading, setLoading] = useState(false)
  const [loadingEvaluations, setLoadingEvaluations] = useState(false)
  const [message, setMessage] = useState('')

  const isEditing = !!evaluation
  useEffect(() => {
    fetchQuestions()
    fetchExistingEvaluations()
  }, [])

  useEffect(() => {
    if (evaluation && evaluation.reponses) {
      const initialResponses = {}
      evaluation.reponses.forEach(r => {
        initialResponses[r.question_id] = r.reponse
      })
      setResponses(initialResponses)
    }
  }, [evaluation])
  
  useEffect(() => {
    if (evaluation?.employe) {
      setEmployeData({
        nom: evaluation.employe.nom || '',
        prenom: evaluation.employe.prenom || '',
        CBU: evaluation.employe.CBU || ''
      })
    }
  }, [evaluation])
  
  const fetchQuestions = async () => {
    try {
      const data = await EvaluationApi.getQuestions(formation.type_formulaire)
      
      setQuestions(data)
      
      // Initialize responses only if not editing
      if (!evaluation) {
        const initialResponses = {}
        data.forEach(q => {
          initialResponses[q.id] = ''
        })
        setResponses(initialResponses)
      }
    } catch (error) {
      console.error('Erreur lors du chargement des questions:', error)
    }
  }
  const groupQuestionsByCritere = (questions) => {
    const grouped = {}
    questions.forEach((q) => {
      if (!grouped[q.critere]) {
        grouped[q.critere] = []
      }
      grouped[q.critere].push(q)
    })
    return grouped
  }
  
  const groupedQuestions = groupQuestionsByCritere(questions)

  const fetchExistingEvaluations = async () => {
    setLoadingEvaluations(true)
    try {
      const data = await EvaluationApi.getFormationEvaluations(formation.id)
      setExistingEvaluations(data)
      data.forEach((evaluation, index) => {
        if (evaluation.employe) {
          console.log(`Évaluation ${index + 1}: ${evaluation.employe.nom} ${evaluation.employe.prenom}`);
        } else {
          console.log(`Évaluation ${index + 1}: employé manquant ou non chargé`);
        }
      });

    } catch (error) {
      console.error('Erreur lors du chargement des évaluations:', error)
    } finally {
      setLoadingEvaluations(false)
    }
  }
  ///MAX DES EVALUATIONS
  const quotaAtteint = existingEvaluations.length >= formation.nombre_personnes;
  const handleEmployeChange = (e) => {
    setEmployeData({
      ...employeData,
      [e.target.name]: e.target.value
    })
  }

  const handleResponseChange = (questionId, value) => {
    setResponses({
      ...responses,
      [questionId]: value
    })
  }

  const handleEditExistingEvaluation = async (evaluationId) => {
    try {
      const evaluationData = await EvaluationApi.getEvaluation(evaluationId)
      onEdit(evaluationData)
    } catch (error) {
      alert('Erreur lors du chargement de l\'évaluation.')
    }
  }

  const handleDeleteEvaluation = async (evaluationId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette évaluation ?')) {
      try {
        await EvaluationApi.deleteEvaluation(evaluationId)
        fetchExistingEvaluations() // Recharger la liste
        setMessage('Évaluation supprimée avec succès!')
        setTimeout(() => setMessage(''), 3000)
      } catch (error) {
        setMessage('Erreur lors de la suppression de l\'évaluation.')
      }
    }
  }
  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (isEditing) {
        // Prepare responses array
        const responsesArray = Object.entries(responses).map(([questionId, reponse]) => ({
          question_id: parseInt(questionId),
          reponse
        }))

        // Update evaluation
        await EvaluationApi.updateEvaluation(evaluation.id, {
          employe: employeData,
          commentaire,
          reponses: responsesArray
        })

        setMessage('Évaluation modifiée avec succès!')
      } else {
        // First, create/get the employee
        const employeResult = await EvaluationApi.createEmploye(employeData)
        const employeId = employeResult.id

        // Prepare responses array
        const responsesArray = Object.entries(responses).map(([questionId, reponse]) => ({
          question_id: parseInt(questionId),
          reponse
        }))

        // Create evaluation
        await EvaluationApi.createEvaluation(formation.id,{
          formation_id: formation.id,
          employe_id: employeId,
          commentaire,
          reponses: responsesArray
        })

        setMessage('Évaluation enregistrée avec succès!')
        fetchExistingEvaluations() // Recharger la liste
        // Reset form after successful creation
        setEmployeData({ nom: '', prenom: '', CBU: '' });
        setCommentaire('');
        const resetResponses = {};
        questions.forEach((q) => {
          resetResponses[q.id] = '';
        });
        setResponses(resetResponses);
    
      }
      
      setTimeout(() => {
        if (isEditing) {
          onSuccess()
        } else {
          
          setMessage('')
        }
      }, 1500)
    } catch (error) {
      setMessage(`Erreur lors de ${isEditing ? 'la modification' : 'l\'enregistrement'} de l\'évaluation.`)
    } finally {
      setLoading(false)
    }
  }

  const getResponseOptions = (question) => {
    if (question.code === 'B04') {
      return ['Trop courte', 'Suffisante', 'Trop longue']
    }
    return ['Insuffisant','Moyen','Bon','Excellent']
  }

  ///PAGINATION
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const totalPages = Math.ceil(existingEvaluations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const visibleEvaluations = existingEvaluations.slice(startIndex, startIndex + itemsPerPage);


  return (
    <div className="evaluation-container">
      {/* Existing Evaluations List */} 
      {!isEditing && (
        <div className="evaluation-list card shadow mb-4">
          <button onClick={() => {if (isEditing) {onCancel(); } else {onSuccess();}}} className="btn btn-secondary">
          ← Retour
          </button>
          <div className="card-body">
          <h3 style={{ marginBottom: '1.5rem' }}>📋 Évaluations existantes pour cette formation</h3>
          
          {loadingEvaluations ? (
            <div className="text-center p-3">
              <div className="spinner-border" role="status">
                <span className="visually-hidden">Chargement...</span>
              </div>
              <p className="mt-2">Chargement des évaluations...</p>
            </div>
          ) : existingEvaluations.length === 0 ? (
            <p className="text-muted fst-italic">
              Aucune évaluation saisie pour cette formation.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Numéro</th>
                    <th>Employé</th>
                    <th>CBU</th>
                    
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEvaluations.map((evalu) => (
                    <tr key={evalu.id}>
                      <td>{evalu.id}</td>
                      <td>{evalu.employe?.nom} {evalu.employe?.prenom}</td>
                      <td>{evalu.employe?.CBU}</td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            onClick={() => handleEditExistingEvaluation(evalu.id)}
                            className="btn btn-custom-warning btn-sm"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteEvaluation(evalu.id)}
                            className="btn btn-custom-danger btn-sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
              <div className="d-flex justify-content-between align-items-center mt-3">
                
                <span>Page {currentPage} / {totalPages}</span>
                <div>
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  ←
                </button>
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  →
                </button>
                </div>
              </div>

            </div>
          )}
        </div>
        </div>
      )}

      {/* Evaluation Form */}
      <div className=" evaluation-form card shadow">
        <div className="card-body">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>{isEditing ? 'Modifier l\'Évaluation' : 'Nouvelle Évaluation'}</h2>
          <p><strong>Formation:</strong> {formation.theme} - {new Date(formation.date_formation).toLocaleDateString('fr-FR')}</p>
          <p><strong>Formateur:</strong> {formation.formateur}</p>
        </div>
        {isEditing && (
          <button
            onClick={() => {
              onCancel(true);
            }}
            className="btn btn-secondary"
          >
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
        {!isEditing && quotaAtteint && (
          <div className="alert alert-warning">
            Le nombre maximal de participants ({formation.nombre_personnes}) a été atteint. Impossible d’ajouter une nouvelle évaluation.
          </div>
        )}

        {/* Employee Information */}
        <div className="card bg-light my-3">
          <div className="card-body">
          <h3 style={{ marginBottom: '1rem' }}>Informations de l'Employé</h3>
          <div className="row">

            <div className="col-md-6 mb-3">
              <label htmlFor="nom" className="form-label">Nom</label>
              <input
                type="text"
                id="nom"
                name="nom"
                value={employeData.nom}
                onChange={handleEmployeChange}
                className="form-control"
                
              />
            </div>
            <div className="col-md-6 mb-3">
              <label htmlFor="prenom" className="form-label">Prénom</label>
              <input
                type="text"
                id="prenom"
                name="prenom"
                value={employeData.prenom}
                onChange={handleEmployeChange}
                className="form-control"
                
              />
            </div>
            <div className="col-md-6 mb-3">
            <label htmlFor="CBU" className="form-label">CBU</label>
            <select
              id="CBU"
              name="CBU"
              value={employeData.CBU}
              onChange={handleEmployeChange}
              className="form-select"
            >
              <option value="">Séléctionner CBU</option>
              <option value="EES">EES</option>
              <option value="ME">ME</option>
              <option value="MPE">MPE</option>
              <option value="PCPR">PCPR</option>
              <option value="SGA">SGA</option>
            </select>
          </div>

          </div>
        </div>
        </div>

        {/* Questions */}
        {Object.entries(groupedQuestions).map(([critere, questionsDuCritere]) => (
          <div key={critere} className="mb-4">
            <h4 className="">Critère {critere}</h4>
      
            {questionsDuCritere.map((question) => (
              <div key={question.id} className="question-card mb-1">
                <div className="row align-items-center">
                  {/* Colonne question */}
                  <div className="col-md-7">
                    <label className="form-label mb-0 ">
                      <strong>{question.code}</strong> – {question.texte_question}
                    </label>
                  </div>

                  {/* Colonne réponses */}
                  <div className="col-md-5 d-flex flex-wrap gap-2">
                    {getResponseOptions(question).map((option) => (
                      <div key={option} className="form-check me-0 ">
                        <input
                          className="form-check-input"
                          type="radio"
                          name={`question_${question.id}`}
                          value={option}
                          checked={responses[question.id] === option}
                          onChange={(e) => handleResponseChange(question.id, e.target.value)}
                          id={`q${question.id}_${option}`}
                        />
                        <label className="form-check-label" htmlFor={`q${question.id}_${option}`}>
                          {option}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}


        {/* Comments */}
        <div className="mb-3">
          <label htmlFor="commentaire" className="form-label">Commentaires de l'employé</label>
          <textarea
            id="commentaire"
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            className="form-control"
            placeholder="Commentaires généraux sur la formation..."
            rows="4"
          />
        </div>

        <div className="d-flex gap-2">
          <button 
            type="submit" 
            className="btn btn-custom-primary"
            disabled={loading || (!isEditing && quotaAtteint)}
          >
            {loading ? 
              (isEditing ? 'Modification...' : 'Enregistrement...') : 
              (isEditing ? '✅ Modifier l\'Évaluation' : '✅ Enregistrer l\'Évaluation')
            }
          </button>
          <button 
            type="button" 
            onClick={onCancel}
            className="btn btn-secondary"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
      </div></div>
      
      
  )
      
}

export default EvaluationForm;