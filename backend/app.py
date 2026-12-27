from flask import Flask, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.exceptions import HTTPException
import psycopg2
from psycopg2 import errors
from dotenv import load_dotenv
from flask_cors import CORS
import os

load_dotenv()

app = Flask(__name__)
CORS(app)


def get_db_connection():
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        connect_timeout=10
    )


def db_query(sql, values=(), fetch=False, one=False):
    conn = None
    cur = None

    try:
        conn = get_db_connection()
        cur = conn.cursor()

        cur.execute(sql, values)

        if fetch:
            return cur.fetchone() if one else cur.fetchall()

        conn.commit()
        return cur.rowcount

    except Exception:
        if conn:
            conn.rollback()
        raise

    finally:
        if cur:
            cur.close()

        if conn:
            conn.close()


@app.errorhandler(HTTPException)
def handle_http_error(error):
    return jsonify({"message": error.description}), error.code


@app.errorhandler(Exception)
def handle_server_error(error):
    app.logger.exception("Server error")
    return jsonify({
        "message": "Something went wrong on the server. Please try again."
    }), 500


@app.route("/")
def home():
    return "Task Management Backend is Running!"


@app.route("/test-db")
def test_db():
    try:
        conn = get_db_connection()
        conn.close()
        return "Database connected successfully!"

    except Exception:
        app.logger.exception("Database connection failed")
        return jsonify({
            "message": "Unable to connect to the database."
        }), 500


@app.route("/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True) or {}

    name = data.get("name")
    email = data.get("email")
    password = data.get("password")

    if not name or not email or not password:
        return "All fields are required!", 400

    try:
        db_query(
            "INSERT INTO users (name, email, password) VALUES (%s, %s, %s)",
            (name, email, generate_password_hash(password))
        )
        return "Signup successful!", 201

    except errors.UniqueViolation:
        return "Email already exists!", 409

    except Exception:
        app.logger.exception("Signup failed")
        return "Unable to complete signup. Please try again.", 500


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email")
    password = data.get("password")

    user = db_query(
        "SELECT id, name, email, password, phone, role FROM users WHERE email = %s",
        (email,), fetch=True, one=True
    )

    if not user or not password or not check_password_hash(user[3], password):
        return "Invalid email or password!", 401

    return jsonify({
        "message": "Login Successful!",
        "id": user[0],
        "name": user[1],
        "email": user[2],
        "phone": user[4],
        "role": user[5]
    })


@app.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.get_json(silent=True) or {}

    user = db_query(
        "SELECT id FROM users WHERE email = %s",
        (data.get("email"),), fetch=True, one=True
    )

    if not user:
        return "No account found!", 404

    return "Email verified! Password reset verification is the next step."


@app.route("/profile/<int:user_id>", methods=["GET"])
def get_profile(user_id):
    user = db_query(
        "SELECT id, name, email, phone, role FROM users WHERE id = %s",
        (user_id,), fetch=True, one=True
    )

    if not user:
        return {"message": "User not found!"}, 404

    return jsonify({
        "id": user[0],
        "name": user[1],
        "email": user[2],
        "phone": user[3],
        "role": user[4]
    })


@app.route("/profile/<int:user_id>", methods=["PUT"])
def update_profile(user_id):
    data = request.get_json(silent=True) or {}

    if not data.get("name"):
        return {"message": "Name is required!"}, 400

    result = db_query(
        "UPDATE users SET name = %s, phone = %s WHERE id = %s",
        (data["name"], data.get("phone"), user_id)
    )

    if result == 0:
        return {"message": "User not found!"}, 404

    return {"message": "Profile updated successfully!"}


@app.route("/employees")
def get_employees():
    employees = db_query(
        "SELECT id, name FROM users WHERE role = 'Employee' ORDER BY name",
        fetch=True
    )

    return jsonify({
        "employees": [
            {"id": emp[0], "name": emp[1]} for emp in employees
        ]
    })


@app.route("/tasks", methods=["GET"])
def get_all_tasks():
    tasks = db_query("""
        SELECT
            t.id,
            t.title,
            t.description,
            t.assigned_to,
            t.assigned_by,
            u.name,
            t.priority,
            t.due_date,
            t.status
        FROM tasks t
        LEFT JOIN users u ON t.assigned_to = u.id
        ORDER BY t.id DESC
    """, fetch=True)

    return jsonify({
        "tasks": [
            {
                "id": t[0],
                "title": t[1],
                "description": t[2],
                "assigned_to": t[3],
                "assigned_by": t[4],
                "employee": t[5],
                "priority": t[6],
                "due_date": t[7].strftime("%Y-%m-%d") if t[7] else None,
                "status": t[8]
            } for t in tasks
        ]
    })


@app.route("/tasks/<int:employee_id>", methods=["GET"])
def get_employee_tasks(employee_id):
    tasks = db_query("""
        SELECT id, title, description, priority, due_date, status
        FROM tasks
        WHERE assigned_to = %s
        ORDER BY id DESC
    """, (employee_id,), fetch=True)

    return jsonify({
        "tasks": [
            {
                "id": t[0],
                "title": t[1],
                "description": t[2],
                "priority": t[3],
                "due_date": t[4].strftime("%Y-%m-%d") if t[4] else None,
                "status": t[5]
            } for t in tasks
        ]
    })


@app.route("/tasks", methods=["POST"])
def add_task():
    data = request.get_json(silent=True) or {}

    admin_id = data.get("assigned_by")
    title = data.get("title")
    employee_id = data.get("assigned_to")
    priority = data.get("priority")
    due_date = data.get("due_date")
    status = data.get("status", "Pending")
    description = data.get("description", "")

    admin = db_query(
        "SELECT role FROM users WHERE id = %s",
        (admin_id,), fetch=True, one=True
    )

    if not admin or admin[0] != "Admin":
        return {"message": "Admin access only!"}, 403

    if not title or not employee_id or not priority or not due_date:
        return {"message": "Please fill all task details!"}, 400

    employee = db_query(
        "SELECT id FROM users WHERE id = %s AND role = 'Employee'",
        (employee_id,), fetch=True, one=True
    )

    if not employee:
        return {"message": "Please select a valid employee!"}, 400

    db_query("""
        INSERT INTO tasks
        (title, description, assigned_to, assigned_by, priority, due_date, status)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """, (title, description, employee_id, admin_id, priority, due_date, status))

    return {"message": "Task added successfully!"}, 201


@app.route("/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(silent=True) or {}
    user_id = data.get("user_id")

    role = db_query(
        "SELECT role FROM users WHERE id = %s",
        (user_id,), fetch=True, one=True
    )

    if not role:
        return {"message": "User not found!"}, 404

    if role[0] == "Admin":
        employee = db_query(
            "SELECT id FROM users WHERE id = %s AND role = 'Employee'",
            (data.get("assigned_to"),), fetch=True, one=True
        )

        if not employee:
            return {"message": "Please select a valid employee!"}, 400

        result = db_query("""
            UPDATE tasks
            SET title = %s, description = %s, assigned_to = %s,
                priority = %s, due_date = %s, status = %s
            WHERE id = %s
        """, (
            data.get("title"), data.get("description", ""),
            data.get("assigned_to"), data.get("priority"),
            data.get("due_date"), data.get("status"), task_id
        ))

    elif role[0] == "Employee":
        result = db_query("""
            UPDATE tasks SET status = %s
            WHERE id = %s AND assigned_to = %s
        """, (data.get("status"), task_id, user_id))

        if result == 0:
            return {"message": "Task not assigned to you!"}, 403

    else:
        return {"message": "Access denied!"}, 403

    if result == 0:
        return {"message": "Task not found!"}, 404

    return {"message": "Task updated successfully!"}


@app.route("/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    data = request.get_json(silent=True) or {}
    admin_id = data.get("user_id")

    admin = db_query(
        "SELECT role FROM users WHERE id = %s",
        (admin_id,), fetch=True, one=True
    )

    if not admin or admin[0] != "Admin":
        return {"message": "Admin access only!"}, 403

    conn = None
    cur = None

    try:
        conn = get_db_connection()
        cur = conn.cursor()

        cur.execute(
            "DELETE FROM daily_progress WHERE task_id = %s",
            (task_id,)
        )

        cur.execute(
            "DELETE FROM tasks WHERE id = %s",
            (task_id,)
        )

        if cur.rowcount == 0:
            conn.rollback()
            return {"message": "Task not found!"}, 404

        conn.commit()

        return {"message": "Task deleted successfully!"}

    except Exception:
        if conn:
            conn.rollback()

        app.logger.exception("Task deletion failed")
        return {"message": "Unable to delete task. Please try again."}, 500

    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()


@app.route("/daily-progress", methods=["POST"])
def add_daily_progress():
    data = request.get_json(silent=True) or {}

    employee_id = data.get("employee_id")
    task_id = data.get("task_id")
    description = data.get("description")

    if not employee_id or not task_id or not description:
        return {"message": "All fields are required!"}, 400

    try:
        user = db_query(
            "SELECT role FROM users WHERE id = %s",
            (employee_id,), fetch=True, one=True
        )

        if not user or user[0] != "Employee":
            return {"message": "Only employees can submit reports!"}, 403

        task = db_query(
            "SELECT id FROM tasks WHERE id = %s AND assigned_to = %s",
            (task_id, employee_id), fetch=True, one=True
        )

        if not task:
            return {"message": "Task not assigned to you!"}, 403

        db_query("""
            INSERT INTO daily_progress (task_id, employee_id, description)
            VALUES (%s, %s, %s)
        """, (task_id, employee_id, description))

        return {"message": "Daily progress submitted successfully!"}, 201

    except errors.UniqueViolation:
        return {"message": "Report already submitted today!"}, 409

    except Exception:
        app.logger.exception("Daily progress submission failed")
        return {"message": "Unable to submit report. Please try again."}, 500


@app.route("/daily-progress/<int:employee_id>")
def get_daily_progress(employee_id):
    user = db_query(
        "SELECT role FROM users WHERE id = %s",
        (employee_id,), fetch=True, one=True
    )

    if not user or user[0] != "Employee":
        return {"message": "Employee not found!"}, 403

    reports = db_query("""
        SELECT t.title, dp.work_date, dp.description
        FROM daily_progress dp
        JOIN tasks t ON dp.task_id = t.id
        WHERE dp.employee_id = %s
        ORDER BY dp.work_date DESC
    """, (employee_id,), fetch=True)

    return jsonify({
        "reports": [
            {
                "task": r[0],
                "date": r[1].strftime("%Y-%m-%d"),
                "description": r[2]
            } for r in reports
        ]
    })


@app.route("/admin/daily-progress/<int:admin_id>")
def get_all_daily_progress(admin_id):
    admin = db_query(
        "SELECT role FROM users WHERE id = %s",
        (admin_id,), fetch=True, one=True
    )

    if not admin or admin[0] != "Admin":
        return {"message": "Admin access only!"}, 403

    reports = db_query("""
        SELECT u.name, t.title, dp.work_date, dp.description
        FROM daily_progress dp
        JOIN users u ON dp.employee_id = u.id
        JOIN tasks t ON dp.task_id = t.id
        ORDER BY dp.work_date DESC
    """, fetch=True)

    return jsonify({
        "reports": [
            {
                "employee": r[0],
                "task": r[1],
                "date": r[2].strftime("%Y-%m-%d"),
                "description": r[3]
            } for r in reports
        ]
    })


if __name__ == "__main__":
    app.run(debug=True)