import { createPool } from 'mysql2/promise';
import "dotenv/config";

class Database {
  static #instancia;
  #pool;

  constructor() {
    this.#pool = createPool({
      user: process.env.DB_USER,
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT,
      waitForConnections: true,
      connectionLimit: 10,
    });
  }

  static getInstancia() {
    if (!Database.#instancia) {
      Database.#instancia = new Database();
    }
    return Database.#instancia;
  }

  async query(sql, params = []) {
    const [rows] = await this.#pool.query(sql, params);
    return rows;
  }

  async getConnection() {
    return await this.#pool.getConnection();
  }
}

export const db = Database.getInstancia();
