import React, { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line,
  CartesianGrid,RadarChart,PolarGrid, PolarAngleAxis, PolarRadiusAxis,Radar
} from "recharts";
import {
  Users,
  Smile,
  BookOpen,
  Calendar,
  MapPin,
  User,ArrowLeft,Download,TrendingUp, TrendingDown
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import "./DashboardReports.css";

const COLORS = ["#e74c3c", "#f1c40f", "#3498db", "#2ecc71"];
const CRITERIA = ['A', 'B', 'C', 'D'];

export default function DashboardReports() {
  const [evaluation, setEvaluation] = useState(null);
  const [filteredQuestions, setFilteredQuestions] = useState([]);
  const [participants, setParticipants] = useState(0);
  const [satisfaction, setSatisfaction] = useState(null);
  const [criteriaAverages, setCriteriaAverages] = useState([]);
  const [topQuestions, setTopQuestions] = useState([]);
  const [bottomQuestions, setBottomQuestions] = useState([]);

  useEffect(() => {
    window.electronAPI.loadEvaluation(1).then(data => {
      setEvaluation(data);
      setFilteredQuestions(data?.questions || []);
    });
  }, []);

  useEffect(()=>{
    window.electronAPI.getParticipants(1).then(p=>{
        setParticipants(p);
    })
  }, []);
  useEffect(()=>{
    window.electronAPI.getSatisfaction(1).then(e=>{
        setSatisfaction(e);
    })
  }, []);

  useEffect(() => {
    if (!filteredQuestions.length) return;
    // Calculate criteria averages
    const critAverages = CRITERIA.map(crit => {
      // Find all questions with code starting with this criteria
      const critQuestions = filteredQuestions.filter(q => q.code.startsWith(crit));
      if (!critQuestions.length) return { name: crit, avg: 0 };
      // Average of averages
      const avg = critQuestions.reduce((sum, q) => sum + avgScore(q), 0) / critQuestions.length;
      return { name: crit, avg: Number(avg.toFixed(2)) };
    });
    setCriteriaAverages(critAverages);

    // Calculate top/bottom 3 questions
    const scored = filteredQuestions.map(q => ({ code: q.code, avg: avgScore(q) }));
    const sorted = [...scored].sort((a, b) => b.avg - a.avg);
    setTopQuestions(sorted.slice(0, 3));
    setBottomQuestions(sorted.slice(-3).reverse());
  }, [filteredQuestions]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getCriteriaName = (criteria) => {
    const names = {
      'A': 'Organisation',
      'B': 'Contenu',
      'C': 'Animation',
      'D': 'Application',
      'E': 'Appréciation Globale'
    };
    return names[criteria] || criteria;
  };

  const getCriteriaColor = (criteria) => {
    const colors = {
      'A': '#0d6efd',
      'B': '#198754',
      'C': '#6f42c1',
      'D': '#fd7e14',
      'E': '#dc3545'
    };
    return colors[criteria] || '#6c757d';
  };
  const QUESTION_LABELS = {
    A01: "L'organisation générale de la formation (invitation, planning, suivi)",
    A02: "L’aménagement de la salle et les équipements",
    A03: "La pertinence du matériel pédagogique",
    B01: "L’atteinte des objectifs pédagogiques",
    B02: "La méthode pédagogique est-elle adaptée à vos attentes ?",
    B03: "L’intégration d’études de cas ou de mises en situation",
    C01: "La maîtrise du contenu par l'animateur",
    C02: "La présentation claire et engageante du contenu",
    C03: "L’interaction et la dynamique de groupe pendant la formation",
    D01: "L’adaptation du programme aux réalités professionnelles",
    D02: "La possibilité d'appliquer les acquis immédiatement dans votre travail",
    D03: "La valeur ajoutée des échanges avec les autres participants"
  };
  
  if (!evaluation) return <div className="dashboard-loading">Chargement...</div>;

  const { metadata = {}, questions = [] } = evaluation;
  const { theme = "", date = "", location = "", trainer = "" } = metadata;

  // Ratings Table
  const ratingsTable = filteredQuestions.map(q => ({
    code: q.code,
    ...q.responses,
  }));

  // Bar Chart Data
  const barData = filteredQuestions.map(q => ({
    code: q.code,
    Mediocre: Number(q.responses.Mediocre || 0),
    Moyen: Number(q.responses.Moyen || 0),
    Bon: Number(q.responses.Bon || 0),
    Excellent: Number(q.responses.Excellent || 0),
    Suffisant: Number(q.responses.Suffisant || 0),
  }));

  // Pie Chart Data
  const totalRatings = { Mediocre: 0, Moyen: 0, Bon: 0, Excellent: 0 };
  filteredQuestions.forEach(q => {
    Object.keys(totalRatings).forEach(rating => {
      totalRatings[rating] += Number(q.responses[rating] || 0);
    });
  });
  const pieData = Object.keys(totalRatings).map((key, idx) => ({
    name: key,
    value: totalRatings[key],
    color: COLORS[idx],
  }));

  // Average Score per Question
  function avgScore(q) {
    const totalResponses = Object.values(q.responses).reduce((a, b) => a + Number(b), 0) || 1;
  
    if (q.code === 'B04') {
      const score =
        (Number(q.responses['Trop courte'] || 0) * 1 +
         Number(q.responses['Suffisante'] || 0) * 2 +
         Number(q.responses['Trop longue'] || 0) * 3);
      return score / totalResponses;
    } else {
      const score =
        (Number(q.responses['Mediocre'] || 0) * 1 +
         Number(q.responses['Moyen'] || 0) * 2 +
         Number(q.responses['Bon'] || 0) * 3 +
         Number(q.responses['Excellent'] || 0) * 4);
      return score / totalResponses;
    }
  }

  

  const avgScores = filteredQuestions.map(q => ({
    code: q.code,
    avg: avgScore(q),
  }));
  
  const handleExportPDF = async () => {
    const input = document.body; // ou document.getElementById('main-content') si tu veux une section spécifique
  
    try {
      const canvas = await html2canvas(input, {
        useCORS: true,
        scale: 1, // pour meilleure qualité
      });
  
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
  
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
  
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let position = 0;

      while (position < imgHeight) {
        pdf.addImage(
          imgData,
          'PNG',
          0,
          -position,
          imgWidth,
          imgHeight
        );

        position += pageHeight;

        if (position < imgHeight) {
          pdf.addPage();
        }
      }

      pdf.save('dashboard.pdf');
    } catch (err) {
      console.error('Erreur export PDF :', err);
    }
  };
  
  const criteriaChartData = criteriaAverages.map(c => ({
    criteria: c.name,
    score: c.avg,
    label: getCriteriaName(c.name),          // ex: 'Organisation et Logistique'
    fill: getCriteriaColor(c.name) 
  }));
  
  const radarData = criteriaChartData; // same structure works for RadarChart
  const getB04Distribution = () => {
    const b04 = filteredQuestions.find(q => q.code === 'B04');
    if (!b04 || !b04.responses) return null;
  
    return {
      'Trop court': b04.responses['Trop courte'] || 0,
      'Suffisant': b04.responses['Suffisante'] || 0,
      'Trop long': b04.responses['Trop longue'] || 0
    };
  };
  
  const b04Distribution = getB04Distribution();
  const b04 = filteredQuestions.find(q => q.code === 'B04');
  const b04Average = b04 ? avgScore(b04) : null;
  const b04Label = b04Average !== null
  ? b04Average <= 2.5
    ? 'Trop court'
    : b04Average > 3.5
      ? 'Trop long'
      : 'Suffisant'
  : null;

  
  return (

    <div className="min-vh-100 bg-light p-4">
    <div className="container-fluid">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div className="d-flex align-items-center">
          <button className="btn btn-outline-secondary me-3 d-flex align-items-center">
            <ArrowLeft size={16} className="me-1" />
            Retour
          </button>
          <div>
            <h1 className="display-6 fw-bold text-dark mb-1">{theme}</h1>
            <p className="text-muted mb-0">Rapport de l'évaluation à chaud</p>
          </div>
        </div>
        <button onClick={handleExportPDF} className="btn btn-success d-flex align-items-center">
          <Download size={16} className="me-2" />
          Exporter en PDF
        </button>
      </div>
      {/* Metadata Cards */}
      <div className="row g-3 mb-4">
          <div className="col-md-6 col-lg">
            <div className="dashboard-card p-3">
              <div className="d-flex align-items-center">
                <Calendar size={24} className="text-muted me-3" />
                <div>
                  <div className="small text-muted">Date</div>
                  <div className="fw-semibold">{date}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-6 col-lg">
            <div className="dashboard-card p-3">
              <div className="d-flex align-items-center">
                <MapPin size={24} className="text-muted me-3" />
                <div>
                  <div className="small text-muted">Lieu</div>
                  <div className="fw-semibold">{location}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-6 col-lg">
            <div className="dashboard-card p-3">
              <div className="d-flex align-items-center">
                <User size={24} className="text-muted me-3" />
                <div>
                  <div className="small text-muted">Formateur</div>
                  <div className="fw-semibold">{trainer}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-6 col-lg">
            <div className="dashboard-card p-3">
              <div className="d-flex align-items-center">
                <Users size={24} className="text-muted me-3" />
                <div>
                  <div className="small text-muted">Participants</div>
                  <div className="fw-semibold">{participants}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-6 col-lg">
            <div className="dashboard-card p-3">
              <div className="d-flex align-items-center">
                <div className="bg-info rounded-circle d-flex align-items-center justify-content-center me-3" style={{ width: '24px', height: '24px' }}>
                  <span className="text-white fw-bold small">⏱</span>
                </div>
                <div>
                  <div className="small text-muted">Durée</div>
                  <div className="fw-semibold">
                    {b04Label || '--'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg">
            <div className="dashboard-card p-3">
              <div className="d-flex align-items-center">
                <div className="bg-warning rounded-circle d-flex align-items-center justify-content-center me-3" style={{ width: '24px', height: '24px' }}>
                  <span className="text-white fw-bold small">★</span>
                </div>
                <div>
                  <div className="small text-muted">Satisfaction</div>
                  <div className="fw-semibold">{satisfaction !== null ? satisfaction : '--'}/5.0</div>
                </div>
              </div>
            </div>
          </div>
        </div>


        {/* Charts Row */}
        <div className="row g-4 mb-4">
          <div className="col-lg-6">
            <div className="dashboard-card p-4">
              <h3 className="h5 fw-semibold mb-3">Moyennes par critère</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={criteriaChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis domain={[0, 5]} />
                  <Tooltip />
                    <Bar dataKey="score">
                      {criteriaChartData.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="dashboard-card p-4">
              <h3 className="h5 fw-semibold mb-3">Radar des performances</h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={criteriaChartData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="label" />
                  <PolarRadiusAxis domain={[0, 5]} />
                  <Radar 
                    name="Score" 
                    dataKey="score" 
                    stroke="#0d6efd" 
                    fill="#0d6efd" 
                    fillOpacity={0.3} 
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        
        {/* Top and Bottom Questions */}
        <div className="row g-4 mb-4">
          {/* Top Questions */}
          <div className="col-lg-6">
            <div className="dashboard-card p-4">
              <div className="d-flex align-items-center mb-3">
                <TrendingUp size={20} className="text-success me-2" />
                <h3 className="h5 fw-semibold mb-0">Points les plus appréciées:</h3>
              </div>
              <div className="d-grid gap-3">
                {topQuestions.map((q) => (
                  <div key={q.code} className="d-flex justify-content-between align-items-start p-3 bg-success bg-opacity-10 rounded">
                    <div className="flex-grow-1">
                      <p className="fw-semibold mb-1">{QUESTION_LABELS[q.code] || "Description inconnue"}</p>
                      <p className="small text-muted mb-0">Critère : {getCriteriaName(q.code[0])}</p>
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
                <TrendingDown size={20} className="text-danger me-2" />
                <h3 className="h5 fw-semibold mb-0">Points à améliorer:</h3>
              </div>
              <div className="d-grid gap-3">
                {bottomQuestions.map((q) => (
                  <div key={q.code} className="d-flex justify-content-between align-items-start p-3 bg-danger bg-opacity-10 rounded">
                    <div className="flex-grow-1">
                      <p className="fw-semibold mb-1">{QUESTION_LABELS[q.code] || "Description inconnue"}</p>
                      <p className="small text-muted mb-0">Critère : {getCriteriaName(q.code[0])}</p>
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
        
        {/* Average Score per Question */}
        <div className="dashboard-card dashboard-chart">
          <h3>Score moyen par question</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={avgScores} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="code" />
              <YAxis domain={[1, 4]} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="avg" stroke="#8e44ad" fill="#d2b4de" name="Score moyen" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {/* All Questions Table */}
<div className="dashboard-card">
  <div className="p-4 border-bottom">
    <h3 className="h5 fw-semibold mb-0">Toutes les Questions & Résultats</h3>
  </div>
  <div className="table-responsive">
    <table className="table table-hover mb-0">
      <thead className="table-light">
        <tr>
          <th>Question</th>
          <th>Critère</th>
          <th>Médiocre</th>
          <th>Moyen</th>
          <th>Bon</th>
          <th>Excellent</th>
          <th>Moyenne</th>
          <th>Réponses</th>
        </tr>
      </thead>
      <tbody>
        {filteredQuestions.map((q) => {
          const total =
            ['Médiocre', 'Moyen', 'Bon', 'Excellent'].reduce(
              (sum, key) => sum + (parseInt(q.responses?.[key]) || 0),
              0
            );

          return (
            <tr key={q.code}>
              <td>{QUESTION_LABELS[q.code] || q.code}</td>
              <td>
                <span
                  className="badge text-white"
                  style={{
                    backgroundColor: getCriteriaColor(q.code[0]),
                  }}
                >
                  {q.code[0]} - {getCriteriaName(q.code[0])}
                </span>
              </td>
              <td>{q.responses?.['Mediocre'] || 0}</td>
              <td>{q.responses?.['Moyen'] || 0}</td>
              <td>{q.responses?.['Bon'] || 0}</td>
              <td>{q.responses?.['Excellent'] || 0}</td>
              <td className="fw-semibold">{avgScore(q).toFixed(2)}/5.0</td>
              <td>{total}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
</div>


      
    <div className="dashboard-container">

      {/* Ratings Table */}
      <div className="dashboard-card dashboard-table">
        <h3>Détail des réponses</h3>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Médiocre</th>
              <th>Moyen</th>
              <th>Bon</th>
              <th>Excellent</th>
            </tr>
          </thead>
          <tbody>
            {ratingsTable.map(row => (
              <tr key={row.code}>
                <td>{row.code}</td>
                <td>{row.Mediocre}</td>
                <td>{row.Moyen}</td>
                <td>{row.Bon}</td>
                <td>{row.Excellent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </div></div>
  );
  
}