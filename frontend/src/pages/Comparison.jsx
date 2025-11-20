import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import formationApi from '../services/FormationApi';
import { Form, Button, Card, Row, Col, Table, Container, Spinner, ListGroup, Badge } from 'react-bootstrap';
import 'bootstrap-icons/font/bootstrap-icons.css';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const Comparison = () => {
  const [allFormations, setAllFormations] = useState([]);
  const [filteredFormations, setFilteredFormations] = useState([]);
  const [selectedFormations, setSelectedFormations] = useState([]);
  const [criteriaData, setCriteriaData] = useState([]);
  const [cabinetSatisfactionData, setCabinetSatisfactionData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [isLoadingCabinetSatisfaction, setIsLoadingCabinetSatisfaction] = useState(false);
  const [filters, setFilters] = useState({
    cabinet: '',
    type_contrat: ''
  });

  // Fetch all formations on component mount
  useEffect(() => {
    const fetchFormations = async () => {
      try {
        const data = await formationApi.getAllFormations();
        setAllFormations(data);
        setFilteredFormations(data);
        // Load cabinet satisfaction data
        await loadCabinetSatisfactionData(data);
      } catch (error) {
        console.error('Error fetching formations:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFormations();
  }, []);

  // Apply filters when they change
    useEffect(() => {
      let result = [...allFormations];
      
      if (filters.cabinet) {
        result = result.filter(f => f.cabinet === filters.cabinet);
      }
      
      if (filters.type_contrat !== '') {
        const filterValue = parseInt(filters.type_contrat, 10);
        result = result.filter(f => {
          // Compare as integers (1 = normal, 0 = special)
          return f.type_formulaire === filterValue;
        });
      }
      
      setFilteredFormations(result);
    }, [filters, allFormations]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Toggle formation selection
  const toggleFormationSelection = async (formation) => {
    const newSelectedFormations = selectedFormations.some(f => f.id === formation.id)
      ? selectedFormations.filter(f => f.id !== formation.id)
      : [...selectedFormations, formation];
    
    setSelectedFormations(newSelectedFormations);
    
    // Load report data when formations are selected
    if (newSelectedFormations.length > 0) {
      await loadFormationReports(newSelectedFormations);
    } else {
      setCriteriaData([]);
    }
  };

  const calculateGroupAverages = (aggregates, formationId = null) => {
    const scoreMap = {
      Excellent: 5,
      Bon: 4,
      Moyen: 3,
      Insuffisant: 2,
      'Trop longue': 2,
      Suffisante: 5,
      'Trop courte': 1
    };

    const groupSums = {};
    const groupCounts = {};
  
    Object.entries(aggregates).forEach(([key, data]) => {
      const group = data.critere; // A, B, C, D, E or other criteria
      const repartition = data.repartition || {};
      
      // Debug logging
      if (formationId) {
        console.log(`Processing ${key} for formation ${formationId}:`, {
          group,
          repartition,
          total: data.total
        });
      }

      let totalScore = 0;
      let totalResponses = 0;

      Object.entries(repartition).forEach(([response, count]) => {
        if (scoreMap[response]) {
          totalScore += scoreMap[response] * count;
          totalResponses += count;
        }
      });
  
      if (totalResponses > 0) {
        const averageScore = totalScore / totalResponses;
        groupSums[group] = (groupSums[group] || 0) + averageScore;
        groupCounts[group] = (groupCounts[group] || 0) + 1;
        
        if (formationId) {
          console.log(`  -> Average score: ${averageScore.toFixed(2)}`);
        }
      }
    });
  
    // Calculate final average per group (dynamic criteria)
    const groupAverages = {};
    Object.keys(groupSums).forEach(group => {
      if (groupCounts[group]) {
        groupAverages[group] = groupSums[group] / groupCounts[group];
      }
    });
  
    if (formationId) {
      console.log(`Group averages for formation ${formationId}:`, groupAverages);
    }
  
    const values = Object.values(groupAverages);
    const globalAverage = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  
    return { groupAverages, globalAverage };
  };

  // Calculate satisfaction score from aggregates
  const calculateSatisfactionFromAggregates = (aggregates) => {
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
    let totalResponses = 0;

    Object.values(aggregates).forEach(item => {
      if (!item.repartition) return;

      Object.entries(item.repartition).forEach(([response, count]) => {
        const cleanedResponse = response.trim();
        const score = scoreMap[cleanedResponse];
        if (score !== undefined && count > 0) {
          totalScore += score * count;
          totalResponses += count;
        }
      });
    });

    return totalResponses > 0 ? totalScore / totalResponses : 0;
  };

  // Load cabinet satisfaction data
  const loadCabinetSatisfactionData = async (formations) => {
    setIsLoadingCabinetSatisfaction(true);
    try {
      // Group formations by cabinet
      const formationsByCabinet = formations.reduce((acc, formation) => {
        if (!acc[formation.cabinet]) {
          acc[formation.cabinet] = [];
        }
        acc[formation.cabinet].push(formation);
        return acc;
      }, {});

      // Calculate satisfaction for each cabinet
      const cabinetSatisfactionPromises = Object.entries(formationsByCabinet).map(async ([cabinet, cabinetFormations]) => {
        let cabinetTotalScore = 0;
        let cabinetTotalResponses = 0;
        let formationsWithData = 0;

        for (const formation of cabinetFormations) {
          try {
            const report = await formationApi.getFormationReport(formation.id);
            if (report.aggregates) {
              const satisfactionScore = calculateSatisfactionFromAggregates(report.aggregates);
              if (satisfactionScore > 0) {
                cabinetTotalScore += satisfactionScore;
                formationsWithData++;
              }
            }
          } catch (error) {
            console.error(`Error loading report for formation ${formation.id}:`, error);
          }
        }

        return {
          cabinet,
          satisfaction: formationsWithData > 0 ? cabinetTotalScore / formationsWithData : 0,
          totalFormations: cabinetFormations.length,
          formationsWithData,
          totalParticipants: cabinetFormations.reduce((sum, f) => sum + (parseInt(f.nombre_personnes) || 0), 0)
        };
      });

      const results = await Promise.all(cabinetSatisfactionPromises);
      // Filter out cabinets with no satisfaction data and sort by satisfaction
      const validResults = results
        .filter(result => result.satisfaction > 0)
        .sort((a, b) => b.satisfaction - a.satisfaction);
      
      setCabinetSatisfactionData(validResults);
    } catch (error) {
      console.error('Error loading cabinet satisfaction data:', error);
    } finally {
      setIsLoadingCabinetSatisfaction(false);
    }
  };
  
  // Load report data for selected formations
  const loadFormationReports = async (formations) => {
    setIsLoadingReports(true);
    try {
      const reports = await Promise.all(
        formations.map(async (formation) => {
          try {
            const report = await formationApi.getFormationReport(formation.id);
            console.log(`Report data for formation ${formation.id}:`, report);
            const { groupAverages, globalAverage } = calculateGroupAverages(report.aggregates, formation.id);
            return {
              formationId: formation.id,
              formationName: formation.theme,
              criteria: report.aggregates || {},
              groupAverages,     
              globalAverage      
            };
          } catch (error) {
            console.error(`Error loading report for formation ${formation.id}:`, error);
            return {
              formationId: formation.id,
              formationName: formation.theme,
              criteria: {},
              groupAverages: {},
              globalAverage: 0,
              error: true
            };
          }
        })
      );
      
      setCriteriaData(reports);
    } catch (error) {
      console.error('Error loading formation reports:', error);
    } finally {
      setIsLoadingReports(false);
    }
  };

  const prepareGroupComparisonData = () => {
    // Get all unique criteria dynamically from the data
    const allCriteria = new Set();
    criteriaData.forEach(report => {
      Object.keys(report.groupAverages || {}).forEach(critere => {
        allCriteria.add(critere);
      });
    });

    // Create dynamic labels based on actual criteria
    const getCriteriaLabel = (critere) => {
      // You can customize these labels based on your form types
      const criteriaLabels = {
        A: "A - Communication",
        B: "B - Pédagogie", 
        C: "C - Compétence",
        D: "D - Organisation",
        E: "E - Appréciation",
        // Add more criteria labels as needed for different form types
        F: "F - Autre",
        G: "G - Autre"
        // Add any other criteria that might exist in your different form types
      };
      return criteriaLabels[critere] || `${critere} - ${critere}`;
    };
  
    return Array.from(allCriteria).sort().map(critere => {
      const dataPoint = { group: getCriteriaLabel(critere) };
      criteriaData.forEach(report => {
        dataPoint[report.formationName] = report.groupAverages?.[critere] || 0;
      });
      return dataPoint;
    });
  };
  
  
  // Get unique values for filter dropdowns
  const getUniqueValues = (key) => {
    return ['', ...new Set(allFormations.map(f => f[key]).filter(Boolean))];
  };

  // Prepare data for charts
  const prepareChartData = () => {
    return selectedFormations.map(formation => ({
      name: formation.theme,
      'Durée (heures)': (formation.duree_jour * 8) + (formation.duree_heure || 0),
      'Nombre de participants': formation.nombre_personnes,
      'Type de contrat': formation.type_formulaire,
      'Cabinet': formation.cabinet,
      'Formateur': formation.formateur
    }));
  };

  // Calculate summary statistics
  const calculateStats = () => {
    if (selectedFormations.length === 0) return null;
    
    const totalParticipants = selectedFormations.reduce((sum, f) => sum + (parseInt(f.nombre_personnes) || 0), 0);
    const totalHours = selectedFormations.reduce((sum, f) => {
      return sum + ((f.duree_jour || 0) * 8) + (f.duree_heure || 0);
    }, 0);
    
    return {
      totalFormations: selectedFormations.length,
      totalParticipants,
      averageParticipants: totalParticipants / selectedFormations.length,
      totalHours,
      averageHours: totalHours / selectedFormations.length
    };
  };

  // Prepare criteria comparison data for the chart
  const prepareCriteriaComparisonData = () => {
    if (criteriaData.length === 0 || isLoadingReports) return [];
    
    // Get all unique criteria codes from all formations
    const allCriteria = new Set();
    criteriaData.forEach(report => {
      Object.keys(report.criteria).forEach(criteriaCode => {
        allCriteria.add(criteriaCode);
      });
    });
    
    // Transform data for the chart
    return Array.from(allCriteria).map(criteriaCode => {
      const criteriaDataPoint = {
        criteria: criteriaCode,
      };
      
      // Add average score for each formation that has this criteria
      criteriaData.forEach(report => {
        if (report.criteria[criteriaCode]) {
          const repartition = report.criteria[criteriaCode].repartition || {};
          const totalScore =
            (repartition['Très satisfait'] || 0) * 5 +
            (repartition['Satisfait'] || 0) * 4 +
            (repartition['Neutre'] || 0) * 3 +
            (repartition['Insatisfait'] || 0) * 2 +
            (repartition['Très insatisfait'] || 0) * 1;
          
          const totalResponses =
            (repartition['Très satisfait'] || 0) +
            (repartition['Satisfait'] || 0) +
            (repartition['Neutre'] || 0) +
            (repartition['Insatisfait'] || 0) +
            (repartition['Très insatisfait'] || 0);
          
          criteriaDataPoint[report.formationName] = totalResponses > 0 ? totalScore / totalResponses : 0;
        }
      });
      
      return criteriaDataPoint;
    });
  };
  const calculateGlobalSatisfaction = () => {
    if (!criteriaData || criteriaData.length === 0) return 0;
  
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
  
    criteriaData.forEach(report => {
      const aggregates = report.criteria || {};
  
      Object.values(aggregates).forEach(item => {
        if (!item.repartition) return;
  
        Object.entries(item.repartition).forEach(([response, count]) => {
          const cleanedResponse = response.trim();
          const score = scoreByResponse[cleanedResponse];
          if (score !== undefined) {
            totalScore += score * count;
            totalResponses += count;
          }
        });
      });
    });
  
    return totalResponses > 0 ? (totalScore / totalResponses).toFixed(2) : 0;
  };
  
  const globalSatisfaction = calculateGlobalSatisfaction();

  

  // Additional analytics data
  const getCabinetStats = () => {
    const cabinetData = allFormations.reduce((acc, formation) => {
      if (!acc[formation.cabinet]) {
        acc[formation.cabinet] = {
          name: formation.cabinet,
          formations: 0,
          participants: 0,
          totalHours: 0
        };
      }
      acc[formation.cabinet].formations += 1;
      acc[formation.cabinet].participants += parseInt(formation.nombre_personnes) || 0;
      acc[formation.cabinet].totalHours += ((formation.duree_jour || 0) * 8) + (formation.duree_heure || 0);
      return acc;
    }, {});

    return Object.values(cabinetData);
  };

  const getFormateurStats = () => {
    const formateurData = allFormations.reduce((acc, formation) => {
      if (!acc[formation.formateur]) {
        acc[formation.formateur] = {
          name: formation.formateur,
          formations: 0,
          participants: 0
        };
      }
      acc[formation.formateur].formations += 1;
      acc[formation.formateur].participants += parseInt(formation.nombre_personnes) || 0;
      return acc;
    }, {});

    return Object.values(formateurData).sort((a, b) => b.formations - a.formations).slice(0, 5);
  };

  const getMonthlyTrend = () => {
    const monthlyData = allFormations.reduce((acc, formation) => {
      const date = new Date(formation.date_formation);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!acc[monthYear]) {
        acc[monthYear] = {
          month: monthYear,
          formations: 0,
          participants: 0
        };
      }
      acc[monthYear].formations += 1;
      acc[monthYear].participants += parseInt(formation.nombre_personnes) || 0;
      return acc;
    }, {});

    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  };

  const stats = calculateStats();
  const chartData = prepareChartData();
  const cabinetStats = getCabinetStats();
  const formateurStats = getFormateurStats();
  const monthlyTrend = getMonthlyTrend();
  const criteriaComparisonData = prepareCriteriaComparisonData();

  if (isLoading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Chargement des formations...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container fluid className="p-4 bg-light min-vh-100">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Comparaison des Formations</h2>
        <Badge bg="primary" className="fs-6">
          {filteredFormations.length} formations trouvées
        </Badge>
      </div>
      
      <Card className="shadow-sm mb-4">
        <Card.Body>
          <Card.Title>Filtres de comparaison</Card.Title>
          <Row className="mb-3">
            <Col md={5}>
              <Form.Group className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <Form.Label className="mb-0">Cabinet</Form.Label>
                  
                </div>
                <Form.Select 
                  name="cabinet" 
                  value={filters.cabinet}
                  onChange={handleFilterChange}
                >
                  {getUniqueValues('cabinet').map((cabinet, index) => (
                    <option key={index} value={cabinet}>
                      {cabinet || 'Tous les cabinets'}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={5}>
              <Form.Group className="mb-3">
                <Form.Label>Type de contrat</Form.Label>
                    <Form.Select 
                        name="type_contrat" 
                        value={filters.type_contrat}
                        onChange={handleFilterChange}
                        >
                        <option value="">Tous les types</option>
                        <option value="1">Contrat normal</option>
                        <option value="0">Contrat spécial</option>
                    </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Row className="g-4 mb-4">
        <Col lg={8}>
          <Card className="h-100 shadow-sm">
            <Card.Header className="bg-white py-3">
              <Card.Title className="mb-0">Formations disponibles</Card.Title>
              {filteredFormations.length > 0 && (
                    <Button 
                      variant={filteredFormations.length === selectedFormations.length ? 'primary' : 'outline-primary'} 
                      size="sm"
                      onClick={() => {
                        if (filteredFormations.length === selectedFormations.length) {
                          // If all are selected, deselect all
                          setSelectedFormations([]);
                        } else {
                          // Otherwise select all filtered formations
                          setSelectedFormations([...filteredFormations]);
                        }
                      }}
                      className="d-flex align-items-center gap-1"
                    >
                      <i className={`bi ${filteredFormations.length === selectedFormations.length ? 'bi-x-lg' : 'bi-check2-all'}`}></i>
                      <span>({filteredFormations.length})</span>
                    </Button>
                  )}
            </Card.Header>
            
            <Card.Body className="p-0">
              <div className="table-responsive" style={{ maxHeight: '60vh' }}>
                <Table hover className="mb-0">
                  <thead>
                    <tr>
                      <th></th>
                      <th>Date</th>
                      <th>Thème</th>
                      <th>Formateur</th>
                      <th>Durée</th>
                      <th>Participants</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFormations.map(formation => (
                      <tr 
                        key={formation.id}
                        className={selectedFormations.some(f => f.id === formation.id) ? 'table-active' : ''}
                        onClick={() => toggleFormationSelection(formation)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <Form.Check 
                            type="checkbox"
                            checked={selectedFormations.some(f => f.id === formation.id)}
                            onChange={() => {}}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                        <td>{new Date(formation.date_formation).toLocaleDateString()}</td>
                        <td>{formation.theme}</td>
                        <td>{formation.formateur}</td>
                        <td>{formation.duree_jour}j {formation.duree_heure}h</td>
                        <td>{formation.nombre_personnes}</td>
                      </tr>
                    ))}
                    {filteredFormations.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center">Aucune formation trouvée avec les filtres sélectionnés</td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
        
        <Col lg={4}>
          <Card className="h-100 shadow-sm">
            <Card.Header className="bg-white py-3">
              <Card.Title className="mb-0">Résumé de la sélection</Card.Title>
            </Card.Header>
            <Card.Body className="d-flex flex-column">
              {selectedFormations.length > 0 ? (
                <>
                  <Card className="mb-4 border-0 shadow-sm">
                    <Card.Body>
                      <h6 className="text-uppercase text-muted mb-3">Statistiques</h6>
                      <ListGroup variant="flush" className="small">
                        <ListGroup.Item className="d-flex justify-content-between align-items-center px-0">
                          <span>Formations sélectionnées</span>
                          <Badge bg="primary" pill>{stats.totalFormations}</Badge>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between align-items-center px-0">
                          <span>Total participants</span>
                          <strong>{stats.totalParticipants}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between align-items-center px-0">
                          <span>Moyenne participants/formation</span>
                          <strong>{stats.averageParticipants.toFixed(1)}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between align-items-center px-0">
                          <span>Total heures</span>
                          <strong>{stats.totalHours}h</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between align-items-center px-0">
                          <span>Moyenne heures/formation</span>
                          <strong>{stats.averageHours.toFixed(1)}h</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between align-items-center px-0">
                          <span>Satisfaction globale moyenne</span>
                          <strong>{globalSatisfaction} / 5</strong>
                        </ListGroup.Item>
                      </ListGroup>
                    </Card.Body>
                  </Card>
                  
                  <Card className="border-0 shadow-sm">
                    <Card.Body>
                      <h6 className="text-uppercase text-muted mb-3">Répartition par type de contrat</h6>
                      <div style={{ height: '200px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={Object.entries(
                              selectedFormations.reduce((acc, f) => {
                                acc[f.type_formulaire] = (acc[f.type_formulaire] || 0) + 1;
                                return acc;
                              }, {})
                            ).map(([name, value]) => ({ name, value }))}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          >
                            {Object.entries(
                              selectedFormations.reduce((acc, f) => {
                                acc[f.type_formulaire] = (acc[f.type_formulaire] || 0) + 1;
                                return acc;
                              }, {})
                            ).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      </div>
                    </Card.Body>
                  </Card>
                </>
              ) : (
                <div className="text-center text-muted p-4 bg-light rounded">
                  <div style={{ fontSize: '2rem', opacity: 0.5 }}>📊</div>
                  <p className="mt-2 mb-0">Sélectionnez des formations pour voir les statistiques</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {selectedFormations.length > 0 && (
        <Card className="mb-4 shadow-sm">
          <Card.Header className="bg-white py-3">
            <Card.Title className="mb-0">Comparaison des formations sélectionnées</Card.Title>
          </Card.Header>
          <Card.Body>
            <div style={{ height: '400px' }} className="border rounded p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{
                    top: 20,
                    right: 30,
                    left: 20,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
                  <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="Durée (heures)" fill="#8884d8" name="Durée (heures)" />
                  <Bar yAxisId="right" dataKey="Nombre de participants" fill="#82ca9d" name="Nombre de participants" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Additional Analytics Section */}
      
      <Card className="shadow-sm">
        <Card.Header className="bg-white py-3">
          <Card.Title className="mb-0">Tendance mensuelle des formations</Card.Title>
        </Card.Header>
        <Card.Body>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
                <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="formations" stroke="#8884d8" strokeWidth={3} name="Nombre de formations" />
                <Line yAxisId="right" type="monotone" dataKey="participants" stroke="#82ca9d" strokeWidth={3} name="Total participants" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card.Body>
      </Card>
          <Card className="shadow-sm">
            <Card.Header className="bg-white py-3">
              <Card.Title className="mb-0">Performance par Cabinet</Card.Title>
            </Card.Header>
            <Card.Body>
              <div style={{ height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cabinetStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
                    <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="formations" fill="#8884d8" name="Nombre de formations" />
                    <Bar yAxisId="right" dataKey="participants" fill="#82ca9d" name="Total participants" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card.Body>
          </Card>

      
      {/* Cabinet Satisfaction Comparison */}
      <Card className="shadow-sm mb-4">
        <Card.Header className="bg-white py-3">
          <Card.Title className="mb-0">Satisfaction par Cabinet</Card.Title>
        </Card.Header>
        <Card.Body>
          {isLoadingCabinetSatisfaction ? (
            <div className="text-center p-4">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2 mb-0">Calcul des données de satisfaction par cabinet...</p>
            </div>
          ) : cabinetSatisfactionData.length > 0 ? (
            <>
              <div style={{ height: '400px' }} className="mb-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cabinetSatisfactionData}
                    margin={{
                      top: 20,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="cabinet" angle={-45} textAnchor="end" height={60} />
                    <YAxis domain={[0, 5]} />
                    <Tooltip 
                      formatter={(value, name) => {
                        if (name === 'satisfaction') {
                          return [`${value.toFixed(2)} / 5`, 'Satisfaction moyenne'];
                        }
                        return [value, name];
                      }}
                      labelFormatter={(label) => `Cabinet: ${label}`}
                    />
                    <Legend />
                    <Bar 
                      dataKey="satisfaction" 
                      fill="#8884d8" 
                      name="Satisfaction moyenne"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              
              {/* Statistics Table */}
              <div className="mt-4">
                <h6 className="mb-3">Détails par Cabinet</h6>
                <Table striped bordered hover responsive>
                  <thead>
                    <tr>
                      <th>Cabinet</th>
                      <th>Satisfaction Moyenne</th>
                      <th>Formations Totales</th>
                      <th>Nombre d'évaluations</th>
                      <th>Total Participants</th>
                      <th>Écart à la Moyenne</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cabinetSatisfactionData.map((cabinet, index) => {
                      const overallAverage = cabinetSatisfactionData.reduce((sum, c) => sum + c.satisfaction, 0) / cabinetSatisfactionData.length;
                      const difference = cabinet.satisfaction - overallAverage;
                      return (
                        <tr key={index}>
                          <td><strong>{cabinet.cabinet}</strong></td>
                          <td>
                            <Badge bg={cabinet.satisfaction >= 4 ? 'success' : cabinet.satisfaction >= 3 ? 'warning' : 'danger'}>
                              {cabinet.satisfaction.toFixed(2)} / 5
                            </Badge>
                          </td>
                          <td>{cabinet.totalFormations}</td>
                          <td>{cabinet.formationsWithData}</td>
                          <td>{cabinet.totalParticipants}</td>
                          <td>
                            <span className={difference >= 0 ? 'text-success' : 'text-danger'}>
                              {difference >= 0 ? '+' : ''}{difference.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            </>
          ) : (
            <div className="alert alert-info">
              Aucune donnée de satisfaction disponible pour les cabinets.
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Criteria Comparison Section */}
      {selectedFormations.length > 0 && (
        <>
          <Card className="shadow-sm mt-4">
            <Card.Header className="bg-white py-3">
              <Card.Title className="mb-0">Comparaison par Groupes de Critères (A à E)</Card.Title>
            </Card.Header>
            <Card.Body>
              {isLoadingReports ? (
                <div className="text-center p-4">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-2 mb-0">Chargement des données d'évaluation...</p>
                </div>
              ) : criteriaData.some(r => r.error) ? (
                <div className="alert alert-warning">
                  Certaines données d'évaluation n'ont pas pu être chargées.
                </div>
              ) : (
                <div style={{ height: '400px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={prepareGroupComparisonData()}
                      margin={{
                        top: 20,
                        right: 30,
                        left: 20,
                        bottom: 50,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="group" angle={0} textAnchor="middle" />
                      <YAxis domain={[0, 5]} />
                      <Tooltip formatter={(value) => value.toFixed(2)} />
                      <Legend />
                      {selectedFormations.map((formation, index) => (
                        <Bar
                          key={formation.id}
                          dataKey={formation.theme}
                          fill={COLORS[index % COLORS.length]}
                          name={formation.theme}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                  <p className="text-muted small text-center mt-2">
                    Note moyenne sur 5 pour chaque groupe de critères (A à E)
                  </p>
                </div>
              )}
            </Card.Body>
          </Card>
        </>
      )}

    </Container>
  );
};

export default Comparison;