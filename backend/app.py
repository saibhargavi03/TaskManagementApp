
from flask import Flask, request
from werkzeug.security import generate_password_hash, check_password_hash
import psycopg2
from dotenv import load_dotenv
import os

load_dotenv()

DB_NAME = os.getenv("DB_NAME")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT")

app = Flask(__name__)

def get_db_connection():
    connection = psycopg2.connect(
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASSWORD,
        host=DB_HOST,
        port=DB_PORT
    )
    return connection

@app.route("/")
def home():
    return "Task Management Backend is Running!"
@app.route("/test-db")
def test_db():
    try:
        connection = get_db_connection()
        connection.close()
        return "Database connected successfully!"
    except Exception as e:
        return f"Database connection failed: {e}"

@app.route("/signup", methods=["POST"])
def signup():
    return "Signup connected successfully"

if __name__ == "__main__":
    app.run(debug=True)
