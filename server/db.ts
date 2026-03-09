import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let mysqlPool: any = null;
let isUsingMysql = false;

const mysqlConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tourist_safety',
  port: parseInt(process.env.DB_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

export async function initDb() {
  try {
    console.log("Attempting to connect to MySQL...");

    const poolNoDb = mysql.createPool({
      host: mysqlConfig.host,
      user: mysqlConfig.user,
      password: mysqlConfig.password,
      port: mysqlConfig.port,
      waitForConnections: true,
      connectionLimit: 1,
      queueLimit: 0
    });

    const tempConn = await poolNoDb.getConnection();
    await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${mysqlConfig.database}\``);
    tempConn.release();
    await poolNoDb.end();

    mysqlPool = mysql.createPool(mysqlConfig);

    const connection = await mysqlPool.getConnection();
    console.log("MySQL connection successful. Initializing schema...");

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('Tourist', 'Authority', 'Admin') NOT NULL
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS tourist_profiles (
        user_id INT PRIMARY KEY,
        phone VARCHAR(20),
        emergency_contact VARCHAR(255),
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS tourist_locations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        latitude DOUBLE,
        longitude DOUBLE,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS unsafe_zones (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255),
        latitude DOUBLE,
        longitude DOUBLE,
        radius DOUBLE,
        description TEXT
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS emergency_alerts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        latitude DOUBLE,
        longitude DOUBLE,
        status VARCHAR(50) DEFAULT 'Pending',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS incidents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        description TEXT,
        latitude DOUBLE,
        longitude DOUBLE,
        status VARCHAR(50) DEFAULT 'Reported',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS safety_tips (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        category VARCHAR(50) DEFAULT 'General',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const [tips]: any = await connection.query("SELECT COUNT(*) as count FROM safety_tips");

    if (tips[0].count === 0) {
      await connection.query(`
        INSERT INTO safety_tips (title, content, category) VALUES 
        ('Stay in Well-Lit Areas', 'When walking at night, stick to well-lit main streets and avoid shortcuts through dark alleys.', 'General'),
        ('Emergency Contacts', 'Always keep local emergency numbers and your embassy contact information saved in your phone.', 'Emergency'),
        ('Public Transport Safety', 'Use registered taxis or reputable ride-sharing apps. Avoid entering unmarked vehicles.', 'Transport')
      `);
    }

    connection.release();
    isUsingMysql = true;

    console.log("MySQL Database initialized successfully");

  } catch (error: any) {
    console.error("MySQL connection failed:", error.message);
  }
}

export const db = {
  execute: async (sql: string, params: any[] = []) => {
    return await mysqlPool.execute(sql, params);
  },
  query: async (sql: string, params: any[] = []) => {
    return await mysqlPool.query(sql, params);
  }
};

export default db;