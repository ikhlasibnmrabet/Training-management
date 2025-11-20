import { useState, useEffect } from 'react'

import FormationApi from '../services/FormationApi'
import EvaluationApi from '../services/EvaluationApi'

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js'
import { Bar, Radar } from 'react-chartjs-2'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  ResponsiveContainer
} from 'recharts';
import { SortDesc } from 'lucide-react'
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import html2pdf from 'html2pdf.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  ChartTooltip,
  ChartLegend,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler
)

function ReportViewer({ formation, onBack, onEditEvaluation }) {
  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchReport()
  }, [formation.id])

  const fetchReport = async () => {
    try {
      const data = await FormationApi.getFormationReport(formation.id)
      
      setReportData(data)
      console.log(data)
    } catch (error) {
      console.error('Erreur lors du chargement du rapport:', error)
    } finally {
      setLoading(false)
    }
  }


  
  const calculatePercentage = (count, total) => {
    return total > 0 ? Math.round((count / total) * 100) : 0
  }

const calculateSatisfactionScore = () => {
  if (!reportData || !reportData.aggregates) return 0;

  const scoreByResponse = {
    'Excellent': 5,
    'Bon': 4,
    'Moyen': 3,
    'Insuffisant': 2,
    'Trop longue': 2,
    'Suffisante': 5,
    'Trop courte': 1
  };

  let totalScore = 0;
  let totalResponses = 0;

  Object.values(reportData.aggregates).forEach(item => {
    Object.entries(item.repartition).forEach(([response, count]) => {
      const cleanedResponse = response.trim();
      const score = scoreByResponse[cleanedResponse];

      if (score !== undefined) {
        totalScore += score * count;
        totalResponses += count;
      } else {
        console.warn('Réponse non reconnue :', cleanedResponse);
      }
    });
  });

  return totalResponses > 0 ? (totalScore / totalResponses).toFixed(2) : 0;
};


  const calculateCritereAverages = () => {
    if (!reportData || !reportData.aggregates) return null;

    const scoreMap = {
      Excellent: 5,
      Bon: 4,
      Moyen: 3,
      Insuffisant: 2
    };

    const groupedByCritere = {};
    Object.values(reportData.aggregates).forEach(item => {
      const critere = item.critere;
      if (!groupedByCritere[critere]) {
        groupedByCritere[critere] = {
          totalScore: 0,
          totalResponses: 0
        };
      }
      
      Object.entries(item.repartition).forEach(([response, count]) => {
        if (scoreMap[response]) {
          groupedByCritere[critere].totalScore += scoreMap[response] * count;
          groupedByCritere[critere].totalResponses += count;
        }
      });
    });

    const averages = {};
    Object.entries(groupedByCritere).forEach(([critere, data]) => {
      if (data.totalResponses > 0) {
        averages[critere] = (data.totalScore / data.totalResponses).toFixed(2);
      }
    });

    return averages;
  };

  const calculateQuestionAverages = () => {
    if (!reportData || !reportData.aggregates) return [];
    const scoreMap = { Excellent: 5, Bon: 4, Moyen: 3, Insuffisant: 2 };
    
    return Object.values(reportData.aggregates)
      .filter(item => item.code !== 'B04') // Exclude duration question
      .map(item => {
        let totalScore = 0;
        let totalResponses = 0;
        
        Object.entries(item.repartition).forEach(([response, count]) => {
          if (scoreMap[response]) {
            totalScore += scoreMap[response] * count;
            totalResponses += count;
          }
        });
        
        return {
          code: item.code,
          question: item.question,
          critere: item.critere,
          avg: totalResponses > 0 ? (totalScore / totalResponses) : 0
        };
      })
      .sort((a, b) => b.avg - a.avg); // Sort descending
  };
  
  const questionAverages = calculateQuestionAverages();
  const topQuestions = questionAverages.slice(0, 3); // Top 3
  const bottomQuestions = [...questionAverages].reverse().slice(0, 3); // Bottom 3
  
  // Function to get critere name
  const getCriteriaName = (critere) => critere;

  // Group aggregates by critere
  const aggregatesByCritere = {};
  if (reportData && reportData.aggregates) {
    Object.entries(reportData.aggregates).forEach(([key, item]) => {
      const critere = item.critere;
      if (!aggregatesByCritere[critere]) {
        aggregatesByCritere[critere] = [];
      }
      aggregatesByCritere[critere].push(item);
    });
  }

  const chartData = reportData ? {
    labels: Object.keys(calculateCritereAverages() || {}),
    datasets: [
      {
        label: 'Moyenne par Critère',
        data: Object.values(calculateCritereAverages() || {}),
        backgroundColor: 'rgba(54, 162, 235, 0.5)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
        borderRadius: 4
      }
    ]
  } : null;

  // Create radar chart data using critere averages
  const radarChartData = reportData ? {
    labels: Object.keys(calculateCritereAverages() || {}),
    datasets: [
      {
        label: 'Moyenne par Critère',
        data: Object.values(calculateCritereAverages() || {}),
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1,
        pointBackgroundColor: 'rgba(255, 99, 132, 1)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgba(255, 99, 132, 1)'
      }
    ]
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 5,
        grid: {
          color: '#f3f4f6',
        },
        ticks: {
          color: '#6b7280',
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#6b7280',
        },
      },
    },
  }

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      r: {
        angleLines: {
          color: '#e5e7eb',
        },
        grid: {
          color: '#e5e7eb',
        },
        pointLabels: {
          color: '#6b7280',
          font: {
            size: 12,
          },
        },
        ticks: {
          display: false,
        },
        suggestedMin: 0,
        suggestedMax: 5,
      },
    },
  }

  if (loading) {
    return <div className="loading">Génération du rapport...</div>
  }

  if (!reportData) {
    return <div className="message message-error">Erreur lors du chargement du rapport.</div>
  }

  const totalEvaluations = reportData.evaluations.length
  const satisfactionScore = calculateSatisfactionScore()

  // Define possible responses for each question type
  const getPossibleResponses = (code) => {
    if (code === 'B04') {
      return ['Trop longue', 'Suffisante', 'Trop courte'];
    }
    return ['Excellent', 'Bon', 'Moyen', 'Insuffisant'];
  };
  const sortedQuestionAverages = [...questionAverages].sort((a, b) => {
    return a.question.localeCompare(b.question);
  });

  const chunkArray = (arr, chunkSize) => {
    const result = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
      result.push(arr.slice(i, i + chunkSize));
    }
    return result;
  };
  const allCriteria = Object.entries(aggregatesByCritere);
  let firstGroup = [];
let secondGroup = [];
let lastGroup = [];
let hasSecondGroup = false;

if (allCriteria.length === 3) {
  // 2 critères sur la première page, 1 critère + commentaires sur la deuxième
  firstGroup = allCriteria.slice(0, 2);
  lastGroup = allCriteria.slice(2);
} else if (allCriteria.length === 5) {
  // 2 critères sur la première page, 2 critères sur la deuxième, 1 critère + commentaires sur la dernière
  firstGroup = allCriteria.slice(0, 2);
  secondGroup = allCriteria.slice(2, 4);
  lastGroup = allCriteria.slice(4);
  hasSecondGroup = true;
}
  const generatePDF = async () => {
    const sections = document.querySelectorAll('.avoid-break'); // sections à éviter couper
  
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
  
    for (let i = 0; i < sections.length; i++) {
      const canvas = await html2canvas(sections[i], { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const imgProps = {
        width: pageWidth,
        height: (canvas.height * pageWidth) / canvas.width,
      };
  
      if (i > 0) pdf.addPage();
  
      pdf.addImage(imgData, 'PNG', 0, 0, imgProps.width, imgProps.height);
    }
  
    pdf.save('document.pdf');
  };
  

  return (
    <div style={{ background: '#f8f9fa', minHeight: '100vh', padding: '2rem 0' }} id="report-content">
      <div className="container-fluid" style={{ maxWidth: '1400px' }}>
        {/* Header */}
        <div className="avoid-break">
        <div className="report-header">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h1 style={{ fontSize: '2.5rem', fontWeight: '700', color: '#212529', marginBottom: '0.5rem' }}>
              {formation.theme}
              </h1>
              <p style={{ fontSize: '1.25rem', color: '#6c757d', marginBottom: '0' }}>
                Rapport de l'évaluation à chaud
              </p>
            </div>
            <div className="d-flex gap-2">
              <button onClick={onBack} className="btn btn-secondary">
                ← Retour
              </button>
              <button 
                onClick={generatePDF} 
                className="btn btn-custom-success"
              >
                📄 Exporter en PDF
              </button>
            </div>
          </div>

          {/* Info Cards */}
          <div className="row g-3 mt-3">
            <div className="col-md-4 col-lg-2">
              <div className="info-card">
                <div className="info-icon" style={{ background: '#dbeafe' }}>
                  📅
                </div>
                <p className="text-muted small mb-1">Date</p>
                <p className="fw-bold mb-0">
                  {new Date(reportData.formation.date_formation).toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>

            <div className="col-md-4 col-lg-2">
              <div className="info-card">
                <div className="info-icon" style={{ background: '#f3e8ff' }}>
                  📍
                </div>
                <p className="text-muted small mb-1">Lieu</p>
                <p className="fw-bold mb-0">
                  {reportData.formation.lieu}
                </p>
              </div>
            </div>

            <div className="col-md-4 col-lg-2">
              <div className="info-card">
                <div className="info-icon" style={{ background: '#fef3c7' }}>
                  👨‍🏫
                </div>
                <p className="text-muted small mb-1">Formateur</p>
                <p className="fw-bold mb-0">
                  {reportData.formation.formateur}
                </p>
              </div>
            </div>

            <div className="col-md-4 col-lg-2">
              <div className="info-card">
                <div className="info-icon" style={{ background: '#dcfce7' }}>
                  👥
                </div>
                <p className="text-muted small mb-1">Participants</p>
                <p className="fw-bold mb-0">
                  {formation.nombre_personnes}
                </p>
              </div>
            </div>

            <div className="col-md-4 col-lg-2">
              <div className="info-card">
                <div className="info-icon" style={{ background: '#dbeafe' }}>
                  ⏱️
                </div>
                <p className="text-muted small mb-1">Durée</p>
                <p className="fw-bold mb-0">
                  {reportData.formation.duree_jour*8 + reportData.formation.duree_heure}h
                </p>
              </div>
            </div>

            <div className="col-md-4 col-lg-2">
              <div className="info-card">
                <div className="info-icon" style={{ background: '#fef3c7' }}>
                  ⭐
                </div>
                <p className="text-muted small mb-1">Satisfaction</p>
                <p className="fw-bold mb-0">
                  {satisfactionScore}/5.0
                </p>
              </div>
            </div>
          </div>
        </div>


        {/* Charts Section */}
        <div className="row g-4 mb-4">
          {/* Bar Chart */}
          <div className="col-lg-6">
            <div className="chart-container">
              <h3 className="h5 fw-bold text-dark mb-3">
                Moyennes par critère
              </h3>
              <div className="chart-wrapper">
                {chartData && <Bar data={chartData} options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'top',
                    },
                    title: {
                      display: true,
                      text: 'Moyennes par Critère'
                    }
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 5,
                      ticks: {
                        stepSize: 1
                      }
                    }
                  }
                }} />}
              </div>
            </div>
          </div>

          {/* Radar Chart */}
          <div className="col-lg-6">
            <div className="chart-container">
              <h3 className="h5 fw-bold text-dark mb-3">
                Radar des Moyennes par Critère
              </h3>
              <div className="chart-wrapper">
                {radarChartData && <Radar data={radarChartData} options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'top',
                    },
                    title: {
                      display: true,
                      text: 'Moyennes par Critère'
                    }
                  },
                  scales: {
                    r: {
                      beginAtZero: true,
                      max: 5,
                      ticks: {
                        stepSize: 1
                      }
                    }
                  }
                }} />}
              </div>
            </div>
          </div>
        </div>
        </div>
        {/* Top and Bottom Questions */}
        <div className="avoid-break">
        <div className="row g-4 mb-4 ">
          {/* Top Questions */}
          <div className="col-lg-6">
            <div className="dashboard-card p-4">
              <div className="d-flex align-items-center mb-3">
                <span className="text-success me-2">↑</span>
                <h3 className="h5 fw-bold text-dark mb-0">Points les plus appréciés :</h3>
              </div>
              <div className="d-grid gap-3">
                {topQuestions.map((q) => (
                  <div key={q.code} className="d-flex justify-content-between align-items-start p-3 bg-success bg-opacity-10 rounded">
                    <div className="flex-grow-1">
                      <p className="fw-semibold mb-1">{q.question}</p>
                      <p className="small text-muted mb-0">Critère : {getCriteriaName(q.critere)}</p>
                    </div>
                    <span className="badge bg-success ms-3">
                      {q.avg.toFixed(1)}/5.0
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Questions */}
          <div className="col-lg-6">
            <div className="dashboard-card p-4">
              <div className="d-flex align-items-center mb-3">
                <span className="text-danger me-2">↓</span>
                <h3 className="h5 fw-bold text-dark mb-0">Points à améliorer :</h3>
              </div>
              <div className="d-grid gap-3">
                {bottomQuestions.map((q) => (
                  <div key={q.code} className="d-flex justify-content-between align-items-start p-3 bg-danger bg-opacity-10 rounded">
                    <div className="flex-grow-1">
                      <p className="fw-semibold mb-1">{q.question}</p>
                      <p className="small text-muted mb-0">Critère : {getCriteriaName(q.critere)}</p>
                    </div>
                    <span className="badge bg-danger ms-3">
                      {q.avg.toFixed(1)}/5.0
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Line Chart */}
        <div className="row g-4 mb-4">
          <div className="col-lg-12">
            <div className="chart-container">
              <h3 className="h5 fw-bold text-dark mb-3">
                Moyennes par question
              </h3>
              <div className="chart-wrapper">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart
                    data={sortedQuestionAverages}
                    margin={{
                      top: 5,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="code" />
                    <YAxis />
                    <RechartsTooltip />
                    <RechartsLegend />
                    <Line type="monotone" dataKey="avg" stroke="#8884d8" activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
        </div>
        {/* Detailed Statistics */}
        <div className="stats-section">
  {/* Titre + premiers critères (page 1) */}
  <div className="avoid-break mb-5">
    <h3 className="h4 fw-bold text-dark mb-4">
      📊 Statistiques détaillées
    </h3>
    <div className="row g-4">
      {firstGroup.map(([critere, items]) => (
        <div key={critere} className="col-12">
          <div className="stat-question">
            <h3 className="h6 fw-bold text-dark mb-3">
              Critère: {critere}
            </h3>
            {items.map((item, index) => (
              <div key={index} className="row g-2 mb-3">
                <div className="col-12">
                  <p className="fw-medium mb-2">{item.code}: {item.question}</p>
                </div>
                {getPossibleResponses(item.code).map(response => {
                  const count = item.repartition[response] || 0;
                  const total = Object.values(item.repartition).reduce((sum, c) => sum + c, 0);
                  const percentage = calculatePercentage(count, total);
                  return (
                    <div key={response} className="col-md-6 col-lg-3">
                      <div className="stat-response">
                        <span className="fw-medium">{response}</span>
                        <div className="d-flex align-items-center gap-2">
                          <span className="response-count">{count}</span>
                          <span className="response-percentage">{percentage}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
  <div></div>
  
  {hasSecondGroup && (secondGroup.map(([critere, items]) => (
        <div key={critere} className="col-12">
          <div className="stat-question">
            <h3 className="h6 fw-bold text-dark mb-3">
              Critère: {critere}
            </h3>
            {items.map((item, index) => (
              <div key={index} className="row g-2 mb-3">
                <div className="col-12">
                  <p className="fw-medium mb-2">{item.code}: {item.question}</p>
                </div>
                {getPossibleResponses(item.code).map(response => {
                  const count = item.repartition[response] || 0;
                  const total = Object.values(item.repartition).reduce((sum, c) => sum + c, 0);
                  const percentage = calculatePercentage(count, total);
                  return (
                    <div key={response} className="col-md-6 col-lg-3">
                      <div className="stat-response">
                        <span className="fw-medium">{response}</span>
                        <div className="d-flex align-items-center gap-2">
                          <span className="response-count">{count}</span>
                          <span className="response-percentage">{percentage}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )))}
</div>



        {/* Comments Section */}
        <div className="avoid-break mb-5">
  <div className="row g-4">
    {lastGroup.map(([critere, items]) => (
      <div key={critere} className="col-12">
        <div className="stat-question">
          <h3 className="h6 fw-bold text-dark mb-3">Critère: {critere}</h3>
          {items.map((item, index) => (
            <div key={index} className="row g-2 mb-3">
              <div className="col-12">
                <p className="fw-medium mb-2">{item.code}: {item.question}</p>
              </div>
              {getPossibleResponses(item.code).map(response => {
                const count = item.repartition[response] || 0;
                const total = Object.values(item.repartition).reduce((sum, c) => sum + c, 0);
                const percentage = calculatePercentage(count, total);
                return (
                  <div key={response} className="col-md-6 col-lg-3">
                    <div className="stat-response">
                      <span className="fw-medium">{response}</span>
                      <div className="d-flex align-items-center gap-2">
                        <span className="response-count">{count}</span>
                        <span className="response-percentage">{percentage}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>

  {/* lastgroup + 💬 Commentaires */}
  <div className="comments-section mt-5">
    <h3 className="h4 fw-bold text-dark mb-4">
      💬 Commentaires des participants
    </h3>

    <div className="row g-3">
      {reportData.evaluations
        .filter(evaluation => evaluation.commentaire && evaluation.commentaire.trim())
        .map((evaluation, index) => (
          <div key={index} className="col-12">
            <div className="comment-card">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-bold text-dark">
                  {evaluation.nom} {evaluation.prenom}
                </span>
              </div>
              <div className="comment-text">
                <p className="mb-0 fst-italic text-warning-emphasis">
                  "{evaluation.commentaire}"
                </p>
              </div>
            </div>
          </div>
      ))}

      {reportData.evaluations.filter(e => e.commentaire && e.commentaire.trim()).length === 0 && (
        <div className="col-12">
          <p className="text-muted fst-italic text-center p-4">
            Aucun commentaire n'a été saisi pour cette formation.
          </p>
        </div>
      )}
    </div>
  </div>
</div>


      </div>
      <div id="report-content">
        {/* The rest of your report JSX goes here */}
      </div>
    </div>
  )
}

export default ReportViewer