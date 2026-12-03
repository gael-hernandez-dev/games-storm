import mysql.connector
import os
from dotenv import load_dotenv

# Cargar variables de entorno desde la carpeta DB si existe, o desde la raíz
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "DB", ".env"))
load_dotenv()

class DB:
    @staticmethod
    def get_connection():
        return mysql.connector.connect(
            host=os.getenv("DB_HOST", "localhost"),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME", "games_storm"),
            port=os.getenv("DB_PORT", "3306")
        )

    @staticmethod
    def query(sql, params=(), fetch_one=False):
        conn = DB.get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(sql, params)
        if fetch_one:
            result = cursor.fetchone()
        else:
            result = cursor.fetchall()
        cursor.close()
        conn.close()
        return result

    @staticmethod
    def execute(sql, params=()):
        conn = DB.get_connection()
        cursor = conn.cursor()
        cursor.execute(sql, params)
        conn.commit()
        last_id = cursor.lastrowid
        cursor.close()
        conn.close()
        return last_id
