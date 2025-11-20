import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import session from 'express-session';
import  pool  from './connect.js';
import multer from "multer";
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import dayjs from 'dayjs';
import csvCleanerRouter from './csvCleaner.js';

// Import des fonctions MySQL
import { createTables } from './db/dbmysql.js';
import {  
  insertFormation, 
  updateFormation, 
  deleteFormation, 
  getAllFormations,
  getFormation 
} from './db/dbmysql.js';
import { 
  insertEvaluation, 
  getEvaluation, 
  deleteEvaluation, 
  getAllEvaluations,
  getEvaluationWithEmployeAndReponses,
  getEvaluationsWithEmployeByFormationId,
  updateEvaluationComment 
} from './db/dbmysql.js';
import { 
  insertEmploye, 
  getEmployeByName,
  getEmployeById 
} from './db/dbmysql.js';
import { insertUser,deleteUser } from './db/dbmysql.js';
import { getAllQuestions } from './db/dbmysql.js';
import { 
  insertReponse,
  updateReponse,
  deleteReponse,
  getReponsesByEvaluationId 
} from './db/dbmysql.js';
import { getFormationReport } from './db/dbmysql.js';
import { getFormationsCount, getTotalParticipants, getReponses } from './db/dbmysql.js';
import { getUserByEmail } from './db/dbmysql.js';
import { getAuthorizedEmails, addAuthorizedEmail } from './db/dbmysql.js';
import {getAllUsers} from './db/dbmysql.js';
import {getFormationsForUser} from './db/dbmysql.js';
import {deleteReponsesByEvaluationId} from './db/dbmysql.js';
// Initialisation serveur
const app = express();

// Autoriser le frontend à envoyer les cookies de session
app.use(cors({
  origin: ['http://localhost:5173','http://localhost:8080'], // ou ton vrai frontend
  credentials: true
}));

// Configuration du middleware de session
app.use(session({
  secret: 'Xdf83@Lkd992!zm$Ue93^zN0kqwP1rK8', // 🔐 Mets une vraie clé secrète en prod
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // false pour HTTP (dev), true pour HTTPS (prod)
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware requireAuth ici
function requireAuth(req, res, next) {
  console.log("Requête reçue pour authentification");
  console.log("Session utilisateur:", req.session.user);
  if (!req.session.user) {
    console.log("❌ Pas d'utilisateur en session");
    return res.status(401).json({ error: 'Non authentifié' });
  }
  next();
}
// Middleware requireAdmin ici
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès interdit' });
  }
  next();
}
// Middleware checkFormationAccess
async function checkFormationAccess(req, res, next) {
    const formationId = req.params.formationId || req.body.formation_id;
    const userEmail = req.session.user.email; // Email de l'utilisateur connecté
    if (!formationId){
      return res.status(400).json({ error: 'Id formation manquant' });
    }
    try {
      const [formation] = await pool.query(
        `SELECT authorized_emails, createdBy 
         FROM formations 
         WHERE id = ?`,
        [formationId]
      );
      
      if (formation.length === 0) {
        return res.status(404).json({ error: 'Formation non trouvée' });
      }
      
      const { authorized_emails, createdBy } = formation[0];
      
      // L'admin propriétaire a toujours accès
      if (createdBy === userEmail) {
        console.log("created by donc on est bien ", userEmail);
        return next();
      }
      
      // Vérifier si l'user est dans la liste autorisée
      const authorizedEmails = authorized_emails ? JSON.parse(authorized_emails) : [];
      if (!authorizedEmails.includes(userEmail)) {
        return res.status(403).json({ error: 'Accès non autorisé à cette formation' });
      }
      
      next();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erreur de vérification des permissions' });
    }
  }


app.get('/api/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
  res.json(req.session.user);
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: 'Erreur logout' });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

// 🔐 Route POST /login
app.post('/api/login', async (req, res) => {
  console.log("Tentative login avec:");
  try {
    const { email, password } = req.body;
    console.log('Requête login reçue :', email, password);
    
    const user = await getUserByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Utilisateur introuvable' });
    }

    const match = await bcrypt.compare(password, user.motdepasse);
    if (!match) {
      return res.status(401).json({ error: 'Mot de passe incorrect' });
    }
    
    req.session.user = {
      email: user.email,
      role: user.role
    };

    const { motdepasse, ...safeUser } = user;
    res.json(safeUser);

  } catch (error) {
    console.error('Erreur interne /api/login:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});
//MAILS USERS AUTORIZED
app.post('/api/formations/:id/authorize', async (req, res) => {
    const { formationId } = req.params;
    const { emails } = req.body; // Array d'emails
    
    try {
      // Vérifier que l'utilisateur est le créateur
      const [formation] = await pool.query(
        'SELECT createdBy FROM formations WHERE id = ?',
        [formationId]
      );
      
      if (formation[0].createdBy !== req.user.email) {
        return res.status(403).json({ error: 'Seul le créateur peut autoriser des utilisateurs' });
      }
      
      // Mettre à jour la liste
      await pool.query(
        'UPDATE formations SET authorized_emails = ? WHERE id = ?',
        [JSON.stringify(emails), formationId]
      );
      
      res.json({ message: 'Permissions mises à jour' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erreur de mise à jour' });
    }
  });
//USERS
// 🔐 Ajouter un utilisateur (admin seulement)
app.post('/api/users', requireAuth, requireAdmin, async (req, res) => {
    const { nom, prenom, email, motdepasse, role } = req.body;
  
    if (!nom || !prenom || !email || !motdepasse || !role) {
      return res.status(400).json({ error: 'Tous les champs sont requis' });
    }
  
    try {
      const id = await insertUser({ nom, prenom, email, motdepasse, role });
      res.status(201).json({ success: true, id });
    } catch (err) {
      console.error('Erreur création utilisateur :', err);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });
// 🔐 Supprimer un utilisateur (admin seulement)
app.delete('/api/users/:id', requireAuth, requireAdmin, async (req, res) => {
    const { id } = req.params;
  
    try {
      const result = await deleteUser(id);
      res.json({ success: true, result });
    } catch (err) {
      console.error('Erreur suppression utilisateur :', err);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });
//FORMATIONS

// Créer une formation
app.post('/api/formations', requireAuth, async (req, res) => {
  // Injecte automatiquement l'email du créateur
  const formation = {
    ...req.body,
    duree_jour: parseInt(req.body.duree_jour) || 0,
    duree_heure: parseInt(req.body.duree_heure) || 0,
    cabinet: req.body.cabinet || '',
    createdBy: req.session.user.email,
  };
  console.log('POST /api/formations reçue avec:', req.body);
  try {
    const id = await insertFormation(formation);
    console.log('Formation insérée avec id:', id);
    res.status(201).json({ success: true, id });
  } catch (err) {
    console.error('❌ Erreur insertion formation :', err.stack);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

// Modifier une formation
app.put('/api/formations/:id', requireAuth, async (req, res) => {
  console.log("Requête reçue pour mise à jour de formation");
  const user = req.session.user;
  const id = parseInt(req.params.id);

  try {
    const formation = await getFormation(id);
    if (!formation) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }

    if (user.role !== 'admin' && formation.createdBy !== user.email) {
      return res.status(403).json({ error: 'Non autorisé à modifier cette formation' });
    }

    // Si admin, peut modifier visibleToUsers, sinon on garde l'existant
    const visibleToUsers = user.role === 'admin' ?
      (req.body.visibleToUsers ? 1 : 0) : formation.visibleToUsers;

    const updatedFormation = {
      id,
      date_formation: req.body.date_formation,
      formateur: req.body.formateur,
      theme: req.body.theme,
      lieu: req.body.lieu,
      nombre_personnes: req.body.nombre_personnes,
      duree_jour: req.body.duree_jour,
      duree_heure: req.body.duree_heure,
      cabinet: req.body.cabinet,
      type_formulaire: req.body.type_formulaire,
      createdBy: formation.createdBy // ne pas changer le créateur ici
    };

    await updateFormation(updatedFormation);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Erreur modification formation :', err);
    console.error(err.stack);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Supprimer une formation
app.delete('/api/formations/:id', requireAuth, async (req, res) => {
  const user = req.session.user;
  const id = parseInt(req.params.id);

  try {
    const formation = await getFormation(id);
    if (!formation) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }

    if (user.role !== 'admin' && formation.createdBy !== user.email) {
      return res.status(403).json({ error: 'Non autorisé à supprimer cette formation' });
    }
    console.log('DELETE /api/formations avec id:', id);
    
    await deleteFormation(id);
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Erreur suppression formation :', err);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

// Récupérer toutes les formations
app.get('/api/formations', requireAuth, async (req, res) => {
  try {
    const formations = await getAllFormations(req.session.user);
    res.json(formations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur lors de la récupération des formations' });
  }
});

//EVALUATIONS
// Récupérer toutes les évaluations
app.get('/api/evaluations', requireAuth, async (req, res) => {
  const user = req.session.user;
  try {
    let evaluations;

    if (user.role === 'admin') {
      // admin voit tout
      evaluations = await getAllEvaluations();
    } else {
      // user : récupérer les formations accessibles puis filtrer les évaluations
      const formationsVisibles = await getAllFormations(user);
      const formationIds = formationsVisibles.map(f => f.id);

      if (formationIds.length === 0) {
        return res.json([]); // aucun accès
      }

      // Pour MySQL, on doit faire une requête personnalisée ou filtrer côté application
      const allEvaluations = await getAllEvaluations();
      evaluations = allEvaluations.filter(evaluation => formationIds.includes(evaluation.formation_id));
    }

    res.json(evaluations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur lors de la récupération des évaluations' });
  }
});
//insérer un employe
app.post('/api/employes', requireAuth, async (req, res) => {
  const user = req.session.user;
  const { nom, prenom, CBU } = req.body;
  console.log('=== POST /api/employes ===');
  console.log('Utilisateur connecté:', user);
  console.log('Données reçues:', { nom, prenom, CBU });

  try {
    const employeId = await insertEmploye({ nom, prenom, CBU });
    res.json({ success: true, id: employeId });
  } catch (err) {
    console.error('❌ Erreur insertion employe :', err);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});
//insérer une évaluation
app.post('/api/formations/:formationId/evaluations', requireAuth,checkFormationAccess, async (req, res) => {
  const user = req.session.user;
  const { formationId } = req.params;
  const { employe_id, commentaire, reponses } = req.body;

  console.log("📥 Requête reçue pour /api/evaluations :", req.body);

  try {
    // Vérifie que la formation existe
    const formation = await getFormation(formationId);
    if (!formation) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }

    // Vérifie si l'utilisateur est autorisé à ajouter une évaluation
    const autorisé = user.role === 'admin' || formation.createdBy === user.email;
    if (!autorisé) {
      return res.status(403).json({ error: 'Non autorisé à évaluer cette formation' });
    }

    // Vérifie si l'employé existe
    const employe = await getEmployeById(employe_id);
    console.log("Employé trouvé :", employe);
    if (!employe) {
      return res.status(404).json({ error: "Employé introuvable" });
    }else{
      console.log("Employé trouvé :", employe);
    }

    // Insère l'évaluation
    const evaluationId = await insertEvaluation({
      formation_id: formationId,
      employe_id,
      commentaire,
      createdBy: user.email,
    });

    // Insère les réponses si elles existent
    if (Array.isArray(reponses) && reponses.length > 0) {
      for (const r of reponses) {
        await insertReponse({
          evaluation_id: evaluationId,
          question_id: r.question_id,
          reponse: r.reponse,
        });
      }
    }

    res.status(201).json({ success: true, id: evaluationId });

  } catch (err) {
    console.error('❌ Erreur insertion évaluation :', err);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});


//récupérer une évaluation
app.get('/api/evaluations/:id', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const evaluationId = parseInt(req.params.id);
    const fullEvaluation = await getEvaluationWithEmployeAndReponses(evaluationId);

    if (!fullEvaluation) {
      return res.status(404).json({ error: 'Évaluation non trouvée' });
    }

    const formation = await getFormation(fullEvaluation.formation_id);
    if (!formation) {
      return res.status(404).json({ error: 'Formation associée non trouvée' });
    }

    const isAllowed =
      user.role === 'admin' ||
      formation.createdBy === user.email ||
      (formation.authorized_emails && 
       JSON.parse(formation.authorized_emails).includes(user.email));

    if (!isAllowed) {
      return res.status(403).json({ error: 'Non autorisé à consulter cette évaluation' });
    }

    res.json(fullEvaluation);
  } catch (err) {
    console.error('❌ Erreur récupération évaluation :', err);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

//afficher les évaluations avec employé
app.get('/api/formations/:formationId/evaluations', requireAuth, async (req, res) => {
  const formationId = parseInt(req.params.formationId);
  const user = req.session.user;

  try {
    const formation = await getFormation(formationId);

    if (!formation) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }

    const canView = user.role === 'admin' || 
                   formation.createdBy === user.email ||
                   (formation.authorized_emails && 
                    JSON.parse(formation.authorized_emails).includes(user.email));

    if (!canView) {
      return res.status(403).json({ error: 'Non autorisé à voir les évaluations de cette formation' });
    }

    const evaluations = await getEvaluationsWithEmployeByFormationId(formationId);
    res.json(evaluations);

  } catch (err) {
    console.error('❌ Erreur récupération évaluations :', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

//supprimer une évaluation
app.delete('/api/evaluations/:id', requireAuth, async (req, res) => {
  const evaluationId = parseInt(req.params.id);
  const user = req.session.user;

  try {
    // 1. Récupérer l'évaluation
    const evaluation = await getEvaluation(evaluationId);
    if (!evaluation) {
      return res.status(404).json({ error: 'Évaluation non trouvée' });
    }

    // 2. Récupérer la formation liée
    const formation = await getFormation(evaluation.formation_id);
    if (!formation) {
      return res.status(404).json({ error: 'Formation liée non trouvée' });
    }

    // 3. Vérifier les droits
    const canDelete = user.role === 'admin' || formation.createdBy === user.email;
    if (!canDelete) {
      return res.status(403).json({ error: 'Non autorisé à supprimer cette évaluation' });
    }

    // 4. Supprimer
    await deleteEvaluation(evaluationId);
    res.json({ success: true });

  } catch (err) {
    console.error('❌ Erreur suppression évaluation :', err);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

//modifier évaluation
app.put('/api/evaluations/:evaluationId', requireAuth, async (req, res) => {
  const user = req.session.user;
  const { evaluationId } = req.params;
  const { employe, commentaire, reponses } = req.body;

  try {
    console.log(' Requête de mise à jour reçue pour l\'évaluation:', evaluationId);
    console.log('Données reçues:', { employe, commentaire, reponses });
    // 1. Récupérer l'évaluation
    const evaluation = await getEvaluation(evaluationId);
    if (!evaluation) {
      return res.status(404).json({ error: 'Évaluation non trouvée' });
    }

    // 2. Récupérer la formation liée
    const formation = await getFormation(evaluation.formation_id);
    if (!formation) {
      return res.status(404).json({ error: 'Formation liée non trouvée' });
    }

    // 3. Vérifier les droits
    const canEdit = user.role === 'admin' || formation.createdBy === user.email;
    if (!canEdit) {
      return res.status(403).json({ error: 'Non autorisé à modifier cette évaluation' });
    }

    // Mettre à jour le commentaire de l'évaluation s'il est fourni
    if (commentaire !== undefined) {
      await updateEvaluationComment({ id: evaluationId, commentaire });
    }

    // Supprimer les anciennes réponses
    await deleteReponsesByEvaluationId(evaluationId);
    // 5. Mise à jour / insertion des réponses
    // Insérer les nouvelles réponses
    if (Array.isArray(reponses) && reponses.length > 0) {
      for (const r of reponses) {
        await insertReponse({
          evaluation_id: evaluationId,
          question_id: r.question_id,
          reponse: r.reponse
        });
      }
    }

    res.json({ success: true });

  } catch (err) {
    console.error('❌ Erreur modification évaluation :', err);
    res.status(500).json({ success: false, error: 'Erreur serveur' });
  }
});

//récupérer les questions d'un type de formulaire
app.get('/api/questions', requireAuth, async (req, res) => {
  const { type_formulaire } = req.query;
  console.log('Requête reçue GET /api/questions avec type_formulaire =', type_formulaire);

  try {
    const questions = await getAllQuestions(type_formulaire);
    res.json(questions);
  } catch (err) {
    console.error('❌ Erreur récupération questions :', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Route pour récupérer les emails autorisés d'une formation
app.get('/api/formations/:id/authorized', requireAuth, async (req, res) => {
  try {
    const formationId = req.params.id;
    const emails = await getAuthorizedEmails(formationId);
    res.json(emails);
  } catch (error) {
    console.error('Erreur lors de la récupération des emails autorisés:', error);
    res.status(500).json({ error: 'Erreur serveur lors de la récupération des autorisations' });
  }
});
// Route pour ajouter un email autorisé à une formation
app.post('/api/formations/:id/authorized', requireAuth, async (req, res) => {
  try {
    const formationId = req.params.id;
    const { emails } = req.body;
    
    if (!Array.isArray(emails)) {
      return res.status(400).json({ 
        error: 'Format invalide : emails doit être un tableau'
      });
    }

    // Vérifier que l'utilisateur est le créateur
    const [formation] = await pool.query(
      'SELECT createdBy FROM formations WHERE id = ?',
      [formationId]
    );
    
    if (formation.length === 0) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }
    
    if (formation[0].createdBy !== req.session.user?.email) {
      return res.status(403).json({ error: 'Seul le créateur peut modifier les accès' });
    }
    
    await pool.query(
      'UPDATE formations SET authorized_emails = ? WHERE id = ?',
      [JSON.stringify(emails), formationId]
    );
    
    res.json({ 
      success: true,
      message: 'Permissions mises à jour',
      authorized_emails: emails
    });
  } catch (err) {
    console.error('Error in /api/formations/:id/authorize:', err.message);
    res.status(500).json({ error: 'Erreur lors de la mise à jour des accès' });
  }
});
// Route pour supprimer un email autorisé d'une formation
app.delete('/api/formations/:id/authorized', requireAuth, async (req, res) => {
  try {
    const formationId = req.params.id;
    const { email } = req.body;
    console.log("Requête reçue pour suppression de l'email autorisé");
    console.log("Email à supprimer:", email);
    console.log("ID de la formation:", formationId);

    if (!email) {
      return res.status(400).json({ error: 'Email requis pour suppression' });
    }

    // Vérifier que l'utilisateur est le créateur
    const [formation] = await pool.query(
      'SELECT createdBy FROM formations WHERE id = ?',
      [formationId]
    );

    if (formation.length === 0) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }

    if (formation[0].createdBy !== req.session.user?.email) {
      return res.status(403).json({ error: 'Seul le créateur peut modifier les accès' });
    }

    const result = await deleteAuthorizedEmail(formationId, email);

    res.json(result);
  } catch (err) {
    console.error('Erreur dans /api/formations/:id/authorized DELETE:', err.message);
    res.status(500).json({ error: 'Erreur lors de la suppression de l’accès' });
  }
});
app.get('/api/formations/my-formations', requireAuth, async(req,res) =>{
  const user= req.session.user;
  try {
    const formations = await getFormationsForUser(user);
    res.json({success: true,
      data: formations,
      count: formations.length
    });
  } catch (error) {
    console.error('Error getting formations for user:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des formations'
    });
  }
})
//RAPPORT
// Route pour obtenir le rapport d'une formation
app.get('/api/report/:id', requireAuth, requireAdmin, async (req, res) => {
  const formationId = req.params.id;
  const user = req.session.user;
  try {
    const report = await getFormationReport(formationId);
    if (!report) {
      return res.status(404).json({ error: 'Formation non trouvée' });
    }
    res.json(report);
  } catch (error) {
    console.error('Erreur lors de la récupération du rapport :', error);
    res.status(500).json({ error: 'Erreur serveur interne' });
  }
});

// Route pour obtenir le nombre total de formations
app.get('/api/stats/formations-count', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;

    let result;
    if (user.role === 'admin') {
      // total général
      result = await getFormationsCount();
    } else {
      // total filtré
      result = await getFormationsCount(user.email);
    }

    res.json({ total: result.total || 0 });
  } catch (error) {
    console.error('Error getting formations count:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Route pour obtenir le total des participants
app.get('/api/stats/total-participants', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;

    let result;
    if (user.role === 'admin') {
      result = await getTotalParticipants();
    } else {
      result = await getTotalParticipants(user.email);
    }

    res.json({ total: result.total || 0 });
  } catch (error) {
    console.error('Error getting total participants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

//get réponses
app.get('/api/stats/reponses', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;

    let result;
    if (user.role === 'admin') {
      result = await getReponses();
    } else {
      result = await getReponses(user.email);
    }

    res.json(result);
  } catch (error) {
    console.error('Error getting reponses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

//Route pour getAllUSers
// Route pour récupérer tous les utilisateurs
app.get('/api/users', requireAuth, async (req, res) => {
    try {
      const users = await getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Erreur lors de la récupération des utilisateurs :', error);
      res
        .status(500)
        .json({ error: 'Erreur serveur lors de la récupération des utilisateurs' });
    }
  });
  
// Routes
app.use('/api/csv', csvCleanerRouter);

// Error handling middleware for multer errors
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'File too large. Maximum size is 10MB.'
      });
    }
  }
  
  if (error.message === 'Only CSV files are allowed') {
    return res.status(400).json({
      success: false,
      message: 'Only CSV files are allowed'
    });
  }
  
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});



  
  
// Démarrage serveur
const PORT = 3000;
const server = app.listen(PORT, () => {
  console.log(`✅ Serveur backend lancé : http://localhost:${PORT}`);
}).on('error', (err) => {
  console.error('Erreur de démarrage du serveur:', err);
});

// Add global error handlers
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});