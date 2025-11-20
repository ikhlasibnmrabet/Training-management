import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import FormationForm from '../components/FormationForm'
import FormationList from '../components/FormationList'
import EvaluationForm from '../components/EvaluationForm'
import ReportViewer from '../components/FormationRapport';
import StatsApi from '../services/StatsApi';
import '../style/style.css'
import { 
  FileText, 
  BookOpen, 
  BarChart3, 
  TrendingUp, 
  Users, 
  Calendar,
  ArrowRight,
  Activity,
} from 'lucide-react';

function DashboardUser() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Si pas connecté ou rôle différent, redirige vers login
    if (!isAuthenticated || user?.role !== 'user') {
      navigate('/login');
    }
  }, [isAuthenticated, user, navigate]);

  const [formationsCount, setFormationsCount] = useState(0);
  const [participants, setParticipants] = useState(0);
  const [reponses, setReponses] = useState([]);
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [formations, totalParticipants,reponsesData] = await Promise.all([
          StatsApi.getFormationsCount(),
          StatsApi.getTotalParticipants(),
          StatsApi.getReponses(user.email)
        ]);
        setFormationsCount(formations);
        setParticipants(totalParticipants);
        setReponses(reponsesData);
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };

    fetchStats();
  }, []);

  const calculateAverageSatisfaction = (reponses) => {
    const scoreMap = {
      'Excellent': 5,
      'Bon': 4,
      'Moyen': 3,
      'Insuffisant': 2,
      'Trop longue': 2,
      'Suffisante': 5,
      'Trop courte': 1
    };
  
    let totalScore = 0;
    let count = 0;
  
    reponses.forEach(r => {
      const score = scoreMap[r.reponse];
      if (score) {
        totalScore += score;
        count++;
      }
    });
  
    return count > 0 ? (totalScore / count).toFixed(2) : "N/A";
  };
  console.log("🧪 reponses =", reponses);
console.log("🧪 Array.isArray(reponses) =", Array.isArray(reponses));

  const avgSatisfaction = calculateAverageSatisfaction(reponses);
  console.log("🧪 avgSatisfaction =", avgSatisfaction);
  const stats = [
      { name: 'Total Reports', value: formationsCount, icon: FileText, color: 'primary' },
      { name: 'Participants', value: participants, icon: Users, color: 'info' },
      { name: 'Avg. Satisfaction', value: avgSatisfaction, icon: TrendingUp, color: 'warning' },
    ];
  
    const quickActions = [
      {
        title: 'Evaluations',
        description: 'Saisir les évaluations et génerer des rapports',
        href: '/user/reports',
        icon: FileText,
        color: 'primary'
      },
    ];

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
          <h1 className="display-6 fw-bold mb-2">Bienvenue!</h1>
          <p className="lead mb-0 opacity-75">Aperçu de vos activités d'évaluation de formation</p>
        </div>
      </div>
      {/* Stats Grid */}
      <div className="row g-4 mb-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="col-md-6 col-lg-3">
              <div className={`card h-100 stats-card border-${stat.color} card-hover`}>
                <div className="card-body">
                  <div className="d-flex align-items-center justify-content-between">
                    <div>
                      <p className="card-text text-muted small mb-1">{stat.name}</p>
                      <h3 className="card-title mb-0">{stat.value}</h3>
                    </div>
                    <div className={`bg-${stat.color} bg-opacity-10 p-3 rounded-3`}>
                    {Icon && <Icon size={24} className={`text-${stat.color}`} />} 
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {/* Quick Actions */}
      <div className="row g-4 mb-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <div key={action.title} className="col-md-6">
              <Link
                to={action.href}
                className="text-decoration-none"
              >
                <div className="card h-100 card-hover">
                  <div className="card-body">
                    <div className="d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center">
                        <div className={`bg-${action.color} bg-opacity-10 p-3 rounded-3 me-3`}>
                          <Icon size={24} className={`text-${action.color}`} />
                        </div>
                        <div>
                          <h5 className="card-title mb-1">{action.title}</h5>
                          <p className="card-text text-muted small mb-0">{action.description}</p>
                        </div>
                      </div>
                      <ArrowRight size={20} className="text-muted" />
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
       
    </div>
  )
}
export default DashboardUser