import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import FormationForm from '../components/FormationForm'
import FormationList from '../components/FormationList'
import EvaluationForm from '../components/EvaluationForm'
import ReportViewer from '../components/FormationRapport';
import '../style/style.css'

export default function Reports() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);


  const [currentView, setCurrentView] = useState('formations')
  const [selectedFormation, setSelectedFormation] = useState(null)
  const [selectedFormationForReport, setSelectedFormationForReport] = useState(null)
  const [editingFormation, setEditingFormation] = useState(null)
  const [editingEvaluation, setEditingEvaluation] = useState(null)
  
  const renderCurrentView = () => {
    switch (currentView) {
      case 'create-formation':
        return (
          <FormationForm 
            formation={editingFormation}
            onSuccess={() => {
              setCurrentView('formations')
              setEditingFormation(null)
            }}
            onCancel={() => {
              setCurrentView('formations')
              setEditingFormation(null)
            }}
          />
        )
      case 'formations':
        return (
          <FormationList 
            onEvaluate={(formation) => {
              setSelectedFormation(formation)
              setCurrentView('evaluate')
            }}
            onViewReport={(formation) => {
              setSelectedFormationForReport(formation)
              setCurrentView('report')
            }}
            onEdit={(formation) => {
              setEditingFormation(formation)
              setCurrentView('create-formation')
            }}
          />
        )
      case 'evaluate':
        return (
          <EvaluationForm 
            formation={selectedFormation}
            evaluation={editingEvaluation}
            onSuccess={() => {setCurrentView('formations');
              setEditingEvaluation(null);  

            }}
            onCancel={() => {setEditingEvaluation(null);
              setCurrentView('');
              setTimeout(() => setCurrentView('evaluate'), 0); 

            }}
            onEdit={(evaluation) => {
              setEditingEvaluation(evaluation)
            }}
          />
        )
      case 'report':
        return (
          <ReportViewer 
            formation={selectedFormationForReport}
            onBack={() => setCurrentView('formations')}
            onEditEvaluation={(evaluation) => {
              setEditingEvaluation(evaluation)
              setSelectedFormation(selectedFormationForReport)
              setCurrentView('evaluate')
            }}
          />
        )
      default:
        return <FormationList />
    }
  }

  return (
    <div>
      <div className="header">
        <div className="gradient-header rounded-3 p-4  mb-4">
          <h1 className="display-6 fw-bold mb-2">Evaluations et Rapports </h1>
        </div>
      </div>
      
      <div className="container" >
        <nav className="mb-4">
          <div className="d-flex gap-2 flex-wrap">
          <button 
            className={`btn ${currentView === 'formations' ? 'btn-custom-primary' : 'btn-outline-primary'}`}
            onClick={() => setCurrentView('formations')}
          >
            📋 Formations
          </button>
          <button 
            className={`btn ${currentView === 'create-formation' ? 'btn-custom-primary' : 'btn-outline-primary'}`}
            onClick={() => setCurrentView('create-formation')}
          >
            ➕ Nouvelle Formation
          </button>
          </div>
        </nav>

        {renderCurrentView()}
      </div>
    </div>
  )
}