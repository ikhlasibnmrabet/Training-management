import { useState, useEffect } from 'react'
import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  BookOpen, 
  BarChart3, 
  TrendingUp, 
  Users, 
  Calendar,
  ArrowRight,
  Activity
} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import StatsApi from '../services/StatsApi';

export const Dashboard = () => {
  const {user,isAuthenticated} = useAuth();
  const [formationsCount, setFormationsCount] = useState(0);
  const [participants, setParticipants] = useState(0);
  const [reponses, setReponses] = useState([]); 


    useEffect(() => {
        const fetchStats = async () => {
          try {
            const [formations, totalParticipants,reponsesData] = await Promise.all([
              StatsApi.getFormationsCount(),
              StatsApi.getTotalParticipants(),
              StatsApi.getReponses(),
              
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
      
  const stats = [
    { name: 'Formations', value: formationsCount, icon: FileText, color: 'primary' },
    { name: 'Participants', value: participants, icon: Users, color: 'info' },
    { name: 'Satisfaction Globale', value: avgSatisfaction, icon: TrendingUp, color: 'warning' },
  ];

  const quickActions = [
    {
      title: 'Evaluations',
      description: 'Saisir les évaluations et génerer des rapports',
      href: '/admin/reports',
      icon: FileText,
      color: 'primary'
    },
    {
      title: 'Importer les données des formations',
      description: 'Télécharger et traiter les fichiers de formation Excel',
      href: '/admin/ExcelUploader',
      icon: BookOpen,
      color: 'success'
    },
    {
      title: 'Comparer les rapports des formations',
      description: 'Side-by-side comparaison des rapports des formations',
      href: '/admin/comparison',
      icon: Activity,
      color: 'warning'
    },
  ];


  return (
    <div className="container-fluid">
      {/* Header */}
      <div className="gradient-header rounded-3 p-4  mb-4">
        <h1 className="display-6 fw-bold mb-2">Welcome back, {user?.prenom}!</h1>
        <p className="lead mb-0 opacity-75">Here's an overview of your training evaluation activities</p>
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
                      <Icon size={24} className={`text-${stat.color}`} />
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
  );
};