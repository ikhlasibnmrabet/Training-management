import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create pool with retry logic
async function createPoolWithRetry() {
  let pool;
  let retries = 10;
  
  while (retries > 0) {
    try {
      pool = mysql.createPool(dbConfig);
      
      // Test the connection
      const connection = await pool.getConnection();
      console.log('✅ Connecté à la base de données MySQL');
      connection.release();
      
      return pool;
    } catch (err) {
      console.log(`Tentative de connexion échouée (${11 - retries}/10):`, err.message);
      retries--;
      
      if (retries === 0) {
        console.error('❌ Impossible de se connecter à la base de données après 10 tentatives');
        throw err;
      }
      
      // Wait 3 seconds before retrying
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
}

// Initialize the pool
const pool = await createPoolWithRetry();

export default pool;