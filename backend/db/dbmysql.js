import pool from '../connect.js'; // Votre fichier de connexion MySQL
import bcrypt from 'bcrypt';
// Création des tables
export async function createTables() {
  const connection = await pool.getConnection();
  try {
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nom VARCHAR(255) NOT NULL,
        prenom VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        motdepasse VARCHAR(255) NOT NULL,
        role ENUM('admin', 'user') NOT NULL
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS formations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        date_formation VARCHAR(255) NOT NULL,
        formateur VARCHAR(255) NOT NULL,
        theme VARCHAR(255) NOT NULL,
        lieu VARCHAR(255) NOT NULL,
        nombre_personnes INT NOT NULL,
        type_formulaire INT NOT NULL,
        createdBy VARCHAR(255) NOT NULL,
        duree_jour INT DEFAULT 0,
        duree_heure INT DEFAULT 0,
        cabinet VARCHAR(255) DEFAULT '',
        authorized_emails JSON DEFAULT NULL COMMENT 'Liste des emails autorisés pour évaluer/modifier'
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS employes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nom VARCHAR(255) NOT NULL,
        prenom VARCHAR(255) NOT NULL,
        CBU VARCHAR(255) NOT NULL
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS evaluations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        formation_id INT NOT NULL,
        employe_id INT NOT NULL,
        commentaire TEXT,
        createdBy VARCHAR(255) NOT NULL,
        FOREIGN KEY (formation_id) REFERENCES formations(id) ON DELETE CASCADE,
        FOREIGN KEY (employe_id) REFERENCES employes(id) ON DELETE CASCADE
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        critere VARCHAR(255) NOT NULL,
        code VARCHAR(255) NOT NULL,
        texte_question TEXT NOT NULL,
        type_formulaire INT NOT NULL
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS reponses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        evaluation_id INT NOT NULL,
        question_id INT NOT NULL,
        reponse TEXT NOT NULL,
        FOREIGN KEY (evaluation_id) REFERENCES evaluations(id) ON DELETE CASCADE,
        FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
      )
    `);
  } finally {
    connection.release();
  }
}

// USERS
//getusers
export async function getAllUsers() {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query(
      `SELECT id,nom, prenom, email,role FROM users`
    );
    return rows; // Retourne un tableau d'objets { nom, prenom, email }
  } finally {
    connection.release();
  }
}
//insert user
export async function insertUser({ nom, prenom, email, motdepasse, role }) {
  const hashedPassword = await bcrypt.hash(motdepasse, 10); // hash du mot de passe
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(
      `INSERT INTO users (nom, prenom, email, motdepasse, role) VALUES (?, ?, ?, ?, ?)`,
      [nom, prenom, email, hashedPassword, role]
    );
    return result.insertId;
  } finally {
    connection.release();
  }
}

export async function updateUser({ id, nom, prenom, email, motdepasse, role }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(
      'UPDATE users SET nom = ?, prenom = ?, email = ?, motdepasse = ?, role = ? WHERE id = ?',
      [nom, prenom, email, motdepasse, role, id]
    );
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function deleteUser(id) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getUserByEmail(email) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  } finally {
    connection.release();
  }
}


// FORMATIONS
export async function insertFormation(formation) {
  const connection = await pool.getConnection();
  try {
    console.log('Inserting formation with data:', JSON.stringify(formation, null, 2));
    
    const [result] = await connection.execute(`
      INSERT INTO formations (
        date_formation, formateur, theme, lieu, nombre_personnes, 
        type_formulaire, createdBy, duree_jour, duree_heure, cabinet
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      formation.date_formation,
      formation.formateur,
      formation.theme,
      formation.lieu,
      parseInt(formation.nombre_personnes),
      formation.type_formulaire,
      formation.createdBy,
      formation.duree_jour,
      formation.duree_heure,
      formation.cabinet
    ]);
    
    console.log('Insert successful, insertId:', result.insertId);
    return result.insertId;
  } catch (err) {
    console.error('❌ Database error in insertFormation:', err.message);
    throw err;
  } finally {
    connection.release();
  }
}

export async function updateFormation(formation) {
  const connection = await pool.getConnection();
  try {
    console.log('Updating formation with data:', JSON.stringify(formation, null, 2));
    
    const [result] = await connection.execute(`
      UPDATE formations
      SET 
        date_formation = ?, 
        formateur = ?, 
        theme = ?, 
        lieu = ?, 
        nombre_personnes = ?, 
        type_formulaire = ?,
        createdBy = ?,
        duree_jour = ?,
        duree_heure = ?,
        cabinet = ?
      WHERE id = ?
    `, [
      formation.date_formation,
      formation.formateur,
      formation.theme,
      formation.lieu,
      formation.nombre_personnes,
      formation.type_formulaire,
      formation.createdBy,
      formation.duree_jour || 0,
      formation.duree_heure || 0,
      formation.cabinet || '',
      formation.id
    ]);
    
    console.log('Update successful, rows affected:', result.affectedRows);
    return result.affectedRows;
  } catch (err) {
    console.error('❌ Database error in updateFormation:', err.message);
    throw err;
  } finally {
    connection.release();
  }
}

export async function deleteFormation(id) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute('DELETE FROM formations WHERE id = ?', [id]);
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getAllFormations(user) {
  const connection = await pool.getConnection();
  try {
    if (user.role === 'admin') {
      const [rows] = await connection.execute('SELECT * FROM formations');
      return rows;
    } else {
      const [rows] = await connection.execute(`
        SELECT * FROM formations
        WHERE createdBy = ? OR JSON_CONTAINS(authorized_emails, JSON_QUOTE(?))
      `, [user.email, user.email]);
      return rows;
    }
  } finally {
    connection.release();
  }
}

export async function getFormation(id) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute('SELECT * FROM formations WHERE id = ?', [id]);
    return rows[0] || null;
  } finally {
    connection.release();
  }
}

export async function getAuthorizedEmails(formationId) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query(
      'SELECT authorized_emails FROM formations WHERE id = ?',
      [formationId]
    );

    if (rows.length === 0) {
      return [];
    }

    const rawValue = rows[0].authorized_emails;

    // Si la colonne est NULL ou vide → retourne []
    if (!rawValue) {
      return [];
    }

    // Si MySQL renvoie déjà un tableau (colonne JSON)
    if (typeof rawValue === "object") {
      return rawValue;
    }

    // Sinon, on suppose que c'est une chaîne → on parse
    try {
      return JSON.parse(rawValue);
    } catch (err) {
      console.error("Erreur de parsing JSON pour authorized_emails:", rawValue);
      return [];
    }
  } finally {
    connection.release();
  }
}

//add authorized email
export async function addAuthorizedEmail(formationId, email) {
  const connection = await pool.getConnection();
  try {
    // 1. Récupérer les emails existants
    const [rows] = await connection.query(
      'SELECT authorized_emails FROM formations WHERE id = ?',
      [formationId]
    );

    if (rows.length === 0) {
      throw new Error("Formation introuvable");
    }

    // 2. Parser les emails existants
    let authorizedEmails = [];
    if (rows[0].authorized_emails) {
      try {
        authorizedEmails = Array.isArray(rows[0].authorized_emails) 
          ? rows[0].authorized_emails 
          : JSON.parse(rows[0].authorized_emails || '[]');
      } catch (e) {
        console.error("Erreur de parsing des emails existants:", e);
        authorizedEmails = [];
      }
    }

    // 3. Vérifier si l'email existe déjà
    if (authorizedEmails.includes(email)) {
      return {
        success: false,
        message: "Cet email est déjà autorisé"
      };
    }

    // 4. Ajouter le nouvel email
    authorizedEmails.push(email);

    // 5. Mettre à jour la base
    await connection.query(
      'UPDATE formations SET authorized_emails = ? WHERE id = ?',
      [JSON.stringify(authorizedEmails), formationId]
    );

    return {
      success: true,
      message: "Email autorisé ajouté avec succès",
      authorized_emails: authorizedEmails
    };
  } catch (error) {
    console.error("Erreur dans addAuthorizedEmail:", error);
    throw error;
  } finally {
    connection.release();
  }
}
//supprimer un email authorized
// Supprimer un email autorisé
export async function deleteAuthorizedEmail(formationId, email) {
  const connection = await pool.getConnection();
  try {
    // Récupérer les emails existants
    const [rows] = await connection.query(
      'SELECT authorized_emails FROM formations WHERE id = ?',
      [formationId]
    );

    if (rows.length === 0) {
      throw new Error("Formation introuvable");
    }

    let authorizedEmails = [];
    if (rows[0].authorized_emails) {
      try {
        authorizedEmails = Array.isArray(rows[0].authorized_emails)
          ? rows[0].authorized_emails
          : JSON.parse(rows[0].authorized_emails || '[]');
      } catch (e) {
        console.error("Erreur de parsing des emails existants:", e);
        authorizedEmails = [];
      }
    }

    // Vérifier si l'email existe
    if (!authorizedEmails.includes(email)) {
      return {
        success: false,
        message: "Email non trouvé"
      };
    }

    // Supprimer l'email
    authorizedEmails = authorizedEmails.filter(e => e !== email);

    // Mettre à jour la base
    await connection.query(
      'UPDATE formations SET authorized_emails = ? WHERE id = ?',
      [JSON.stringify(authorizedEmails), formationId]
    );

    return {
      success: true,
      message: "Email supprimé avec succès",
      authorized_emails: authorizedEmails
    };
  } catch (error) {
    console.error("Erreur dans deleteAuthorizedEmail:", error);
    throw error;
  } finally {
    connection.release();
  }
}


// EMPLOYES
export async function insertEmploye({ nom, prenom, CBU }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(
      'INSERT INTO employes (nom, prenom, CBU) VALUES (?, ?, ?)',
      [nom, prenom, CBU || '']
    );
    return result.insertId;
  } finally {
    connection.release();
  }
}

export async function updateEmploye({ id, nom, prenom, CBU }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(
      'UPDATE employes SET nom = ?, prenom = ?, CBU = ? WHERE id = ?',
      [nom, prenom, CBU || '', id]
    );
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function deleteEmploye(id) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute('DELETE FROM employes WHERE id = ?', [id]);
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getEmployeByName(nom, prenom) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(
      'SELECT * FROM employes WHERE nom = ? AND prenom = ?',
      [nom, prenom]
    );
    return rows[0] || null;
  } finally {
    connection.release();
  }
}

export async function getEmployeById(id) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute('SELECT * FROM employes WHERE id = ?', [id]);
    return rows[0] || null;
  } finally {
    connection.release();
  }
}

// EVALUATIONS
export async function insertEvaluation({ formation_id, employe_id, commentaire, createdBy }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(`
      INSERT INTO evaluations (formation_id, employe_id, commentaire, createdBy)
      VALUES (?, ?, ?, ?)
    `, [formation_id, employe_id, commentaire, createdBy]);
    return result.insertId;
  } finally {
    connection.release();
  }
}

export async function updateEvaluationComment({ id, commentaire }) {
  const connection = await pool.getConnection();
  try {
    // Convert undefined to null to avoid SQL errors
    const commentValue = commentaire === undefined ? null : commentaire;
    
    const [result] = await connection.execute(
      'UPDATE evaluations SET commentaire = ? WHERE id = ?',
      [commentValue, id]
    );
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function deleteEvaluation(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    
    // Supprimer les réponses associées à cette évaluation
    await connection.execute('DELETE FROM reponses WHERE evaluation_id = ?', [id]);
    
    // Supprimer l'évaluation
    const [result] = await connection.execute('DELETE FROM evaluations WHERE id = ?', [id]);
    
    await connection.commit();
    return result.affectedRows;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getAllEvaluations() {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute('SELECT * FROM evaluations');
    return rows;
  } finally {
    connection.release();
  }
}

export async function getEvaluation(id) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute('SELECT * FROM evaluations WHERE id = ?', [id]);
    return rows[0] || null;
  } finally {
    connection.release();
  }
}

export async function getEvaluationWithEmployeAndReponses(evaluationId) {
  const connection = await pool.getConnection();
  try {
    // Récupération de l'évaluation
    const [evaluationRows] = await connection.execute(
      'SELECT * FROM evaluations WHERE id = ?',
      [evaluationId]
    );
    
    if (!evaluationRows.length) return null;
    const evaluation = evaluationRows[0];

    // Récupération de l'employé lié à l'évaluation
    const [employeRows] = await connection.execute(
      'SELECT id, nom, prenom FROM employes WHERE id = ?',
      [evaluation.employe_id]
    );

    // Récupération des réponses
    const [reponsesRows] = await connection.execute(
      'SELECT * FROM reponses WHERE evaluation_id = ?',
      [evaluationId]
    );

    return { 
      ...evaluation, 
      employe: employeRows[0] || null, 
      reponses: reponsesRows 
    };
  } finally {
    connection.release();
  }
}

export async function getEvaluationsWithEmployeByFormationId(formationId) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(`
      SELECT 
        e.id AS id,
        e.formation_id,
        e.employe_id,
        e.commentaire,
        emp.nom AS employe_nom,
        emp.prenom AS employe_prenom,
        emp.CBU AS employe_CBU
      FROM evaluations e
      JOIN employes emp ON e.employe_id = emp.id
      WHERE e.formation_id = ?
    `, [formationId]);

    return rows.map(e => ({
      id: e.id,
      formation_id: e.formation_id,
      commentaire: e.commentaire,
      employe: {
        id: e.employe_id,
        nom: e.employe_nom,
        prenom: e.employe_prenom,
        CBU: e.employe_CBU
      }
    }));
  } finally {
    connection.release();
  }
}

// QUESTIONS
export async function insertQuestion({ critere, code, texte_question, type_formulaire }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(`
      INSERT INTO questions (critere, code, texte_question, type_formulaire)
      VALUES (?, ?, ?, ?)
    `, [critere, code, texte_question, type_formulaire]);
    return result.insertId;
  } finally {
    connection.release();
  }
}

export async function deleteQuestion(id) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute('DELETE FROM questions WHERE id = ?', [id]);
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getAllQuestions(typeFormulaire) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(
      'SELECT * FROM questions WHERE type_formulaire = ?',
      [typeFormulaire]
    );
    return rows;
  } catch (error) {
    console.error('Erreur dans getAllQuestions :', error);
    throw error;
  } finally {
    connection.release();
  }
}

// REPONSES
export async function insertReponse({ evaluation_id, question_id, reponse }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(`
      INSERT INTO reponses (evaluation_id, question_id, reponse)
      VALUES (?, ?, ?)
    `, [evaluation_id, question_id, reponse]);
    return result.insertId;
  } finally {
    connection.release();
  }
}

export async function updateReponse({ id, reponse }) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(
      'UPDATE reponses SET reponse = ? WHERE id = ?',
      [reponse, id]
    );
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function deleteReponse(id) {
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute('DELETE FROM reponses WHERE id = ?', [id]);
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getReponsesByEvaluationId(evaluation_id) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(
      'SELECT * FROM reponses WHERE evaluation_id = ?',
      [evaluation_id]
    );
    return rows;
  } finally {
    connection.release();
  }
}
// Fonction pour supprimer toutes les réponses d'une évaluation
export async function deleteReponsesByEvaluationId(evaluationId) {
  const [result] = await pool.query(
    'DELETE FROM reponses WHERE evaluation_id = ?',
    [evaluationId]
  );
  return result.affectedRows;
}

// RAPPORT pour récupérer toutes les évaluations d'une formation (avec ses réponses, son employé)
export async function getFormationReport(formationId) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(`
      SELECT
        f.id AS formation_id, f.date_formation, f.lieu, f.formateur, f.nombre_personnes, 
        f.type_formulaire, f.duree_jour, f.duree_heure, f.cabinet,
        e.id AS evaluation_id, e.commentaire,
        emp.id AS employe_id, emp.nom AS employe_nom, emp.prenom AS employe_prenom,
        r.id as reponse_id, r.reponse, q.critere as critere, q.code as code, q.texte_question as question 
      FROM formations f
      LEFT JOIN evaluations e ON e.formation_id = f.id
      LEFT JOIN employes emp ON e.employe_id = emp.id
      LEFT JOIN reponses r ON r.evaluation_id = e.id
      LEFT JOIN questions q ON r.question_id = q.id
      WHERE f.id = ?
    `, [formationId]);

    if (!rows.length) return null;

    // Extraire formation (identique pour toutes les lignes)
    const formation = {
      id: rows[0].formation_id,
      date_formation: rows[0].date_formation,
      lieu: rows[0].lieu,
      formateur: rows[0].formateur,
      duree_jour: rows[0].duree_jour,
      duree_heure: rows[0].duree_heure,
      cabinet: rows[0].cabinet,
    };

    // Construire évaluations avec réponses groupées
    const evaluationsMap = new Map();

    rows.forEach(row => {
      if (!row.evaluation_id) return; // Pas d'évaluation

      if (!evaluationsMap.has(row.evaluation_id)) {
        evaluationsMap.set(row.evaluation_id, {
          id: row.evaluation_id,
          commentaire: row.commentaire,
          employe: {
            id: row.employe_id,
            nom: row.employe_nom,
            prenom: row.employe_prenom,
          },
          reponses: [],
        });
      }

      if (row.question && row.reponse) {
        evaluationsMap.get(row.evaluation_id).reponses.push({
          question: row.question,
          code: row.code,
          critere: row.critere,
          reponse: row.reponse,
        });
      }
    });

    const evaluations = Array.from(evaluationsMap.values());

    // Calcul des agrégats
    const aggregates = {};

    evaluations.forEach(evaluation => {
      evaluation.reponses.forEach(rep => {
        const key = `${rep.critere}__${rep.code}__${rep.question}`;
        if (!aggregates[key]) {
          aggregates[key] = {
            critere: rep.critere,
            code: rep.code,
            question: rep.question,
            total: 0,
            repartition: {}, // pour chaque réponse (ex: Bon, Moyen, etc.)
          };
        }

        if (!aggregates[key].repartition[rep.reponse]) {
          aggregates[key].repartition[rep.reponse] = 0;
        }

        aggregates[key].repartition[rep.reponse]++;
        aggregates[key].total++;
      });
    });

    return { formation, evaluations, aggregates };
  } finally {
    connection.release();
  }
}

// STATS
export async function getTotalParticipants(userEmail = null) {
  const connection = await pool.getConnection();
  try {
    if (!userEmail) {
      // admin = somme totale
      const [rows] = await connection.execute('SELECT SUM(nombre_personnes) AS total FROM formations');
      return rows[0];
    } else {
      // user = somme sur ses formations + celles de l'admin visibles
      const [rows] = await connection.execute(`
        SELECT SUM(nombre_personnes) AS total FROM formations
        WHERE createdBy = ?
        OR JSON_CONTAINS(authorized_emails, JSON_QUOTE(?))
      `, [userEmail, userEmail]);
      return rows[0];
    }
  } finally {
    connection.release();
  }
}

export async function getFormationsCount(userEmail = null) {
  const connection = await pool.getConnection();
  try {
    if (!userEmail) {
      const [rows] = await connection.execute('SELECT COUNT(*) AS total FROM formations');
      return rows[0];
    } else {
      const [rows] = await connection.execute(`
        SELECT COUNT(*) AS total FROM formations
        WHERE createdBy = ?
        OR JSON_CONTAINS(authorized_emails, JSON_QUOTE(?))
      `, [userEmail, userEmail]);
      return rows[0];
    }
  } finally {
    connection.release();
  }
}

// REPONSES
export async function getReponses(userEmail = null) {
  const connection = await pool.getConnection();
  try {
    if (!userEmail) {
      const [rows] = await connection.execute(`
        SELECT r.*, e.createdBy 
        FROM reponses r
        JOIN evaluations e ON r.evaluation_id = e.id
      `);
      return rows;
    } else {
      const [rows] = await connection.execute(`
        SELECT r.*, e.createdBy 
        FROM reponses r
        JOIN evaluations e ON r.evaluation_id = e.id
        JOIN formations f ON e.formation_id = f.id
        WHERE (e.createdBy = ? OR JSON_CONTAINS(f.authorized_emails, JSON_QUOTE(?)));
      `, [userEmail, userEmail]);
      return rows;
    }
  } finally {
    connection.release();
  }
}
export async function getFormationsForUser (user) {
  let query;
  let params = [];

  if (user.role === 'admin') {
    // Admin: select all formations
    query = `
      SELECT * FROM formations
      ORDER BY date_formation DESC
    `;
  } else {
    // Regular user: filter by createdBy or authorized_emails
    query = `
      SELECT * FROM formations
      WHERE createdBy = ?
        OR JSON_CONTAINS(authorized_emails, JSON_QUOTE(?))
      ORDER BY date_formation DESC
    `;
    params = [user.email, user.email];
  }
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(query, params);
    return rows;
  } finally {
    connection.release();
  }
}