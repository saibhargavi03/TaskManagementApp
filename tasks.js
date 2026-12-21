
const API = "https://taskmanagement-backend-sj7b.onrender.com";

const userId = sessionStorage.getItem("userId");
const userRole = sessionStorage.getItem("userRole");

let tasks = [];
let employees = [];
let editId = null;

if (!userId || !userRole) {
    alert("Please login first.");
    window.location.href = "index.html";
}

// Load employees for Admin
async function loadEmployees() {
    const response = await fetch(API + "/employees");
    const data = await response.json();

    employees = data.employees;

    const dropdown = document.getElementById("assignedTo");
    dropdown.innerHTML = '<option value="">Select Employee</option>';

    employees.forEach(employee => {
        dropdown.innerHTML += `
            <option value="${employee.id}">${employee.name}</option>
        `;
    });
}

// Load tasks from PostgreSQL
async function loadTasks() {
    try {
        let url = userRole === "Admin"
            ? API + "/tasks"
            : API + "/tasks/" + userId;

        const response = await fetch(url);
        const data = await response.json();

        tasks = data.tasks || [];
        displayTasks();

    } catch (error) {
        alert("Unable to load tasks.");
        console.log(error);
    }
}

// Add or update task (Admin only)
async function addTask() {
    const title = document.getElementById("taskName").value;
    const assignedTo = document.getElementById("assignedTo").value;
    const priority = document.getElementById("priority").value;
    const deadline = document.getElementById("deadline").value;
    const status = document.getElementById("status").value;

    if (!title || !assignedTo || !priority || !deadline) {
        alert("Please fill all task details.");
        return;
    }

    let task = {
        user_id: userId,
        assigned_by: userId,
        assigned_to: assignedTo,
        title: title,
        description: editId ? tasks.find(t => t.id === editId).description : "",
        priority: priority,
        due_date: deadline,
        status: status
    };

    try {
        let response;

        if (editId === null) {
            response = await fetch(API + "/tasks", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(task)
            });
        } else {
            response = await fetch(API + "/tasks/" + editId, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(task)
            });
        }

        const data = await response.json();
        alert(data.message);

        if (response.ok) {
            editId = null;
            clearForm();
            document.querySelector(".task-form button").textContent = "Add Task";
            loadTasks();
        }

    } catch (error) {
        alert("Unable to save task.");
        console.log(error);
    }
}

// Display tasks
function displayTasks() {
    const table = document.getElementById("taskTable");
    table.innerHTML = "";

    if (tasks.length === 0) {
        table.innerHTML =
            "<tr><td colspan='6'>No tasks available.</td></tr>";
    }

    tasks.forEach(task => {
        let statusClass = "pending";

        if (task.status === "Completed") {
            statusClass = "completed";
        } else if (task.status === "In Progress") {
            statusClass = "in-progress";
        }

        let assignedBy = task.assigned_by ? "Admin" : "—";

        let actions = "";

        if (userRole === "Admin") {
            actions = `
                <button onclick="editTask(${task.id})">Edit</button>
                <button onclick="deleteTask(${task.id})">Delete</button>
            `;
        } else {
            actions = `
                <select id="status-${task.id}">
                    <option ${task.status === "Pending" ? "selected" : ""}>Pending</option>
                    <option ${task.status === "In Progress" ? "selected" : ""}>In Progress</option>
                    <option ${task.status === "Completed" ? "selected" : ""}>Completed</option>
                </select>
                <button onclick="updateStatus(${task.id})">Update</button>
            `;
        }

        table.innerHTML += `
            <tr>
                <td>${task.title}</td>
                <td>${userRole === "Admin" ? assignedBy : "Admin"}</td>
                <td>${task.employee || "You"}</td>
                <td>${task.priority}</td>
                <td>${task.due_date}</td>
                <td>
                    <span class="${statusClass}">${task.status}</span>
                    <br><br>
                    ${actions}
                </td>
            </tr>
        `;
    });

    updateCounts();
}

// Admin: Edit task
function editTask(id) {
    const task = tasks.find(t => t.id === id);

    document.getElementById("taskName").value = task.title;
    document.getElementById("priority").value = task.priority;
    document.getElementById("deadline").value = task.due_date;
    document.getElementById("status").value = task.status;

    if (!task.assigned_to) {
        alert("Task assignment ID is missing. We need a small backend update before editing existing tasks.");
        return;
    }

    document.getElementById("assignedTo").value = task.assigned_to;

    editId = id;
    document.querySelector(".task-form button").textContent = "Update Task";
}

// Employee: Update status only
async function updateStatus(id) {
    const status = document.getElementById("status-" + id).value;

    const response = await fetch(API + "/tasks/" + id, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            user_id: userId,
            status: status
        })
    });

    const data = await response.json();
    alert(data.message);

    if (response.ok) {
        loadTasks();
    }
}

// Admin: Delete task
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    const response = await fetch(API + "/tasks/" + id, {
        method: "DELETE",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({user_id: userId})
    });

    const data = await response.json();
    alert(data.message);

    if (response.ok) {
        loadTasks();
    }
}

// Clear form
function clearForm() {
    document.getElementById("taskName").value = "";
    document.getElementById("assignedBy").value = "";
    document.getElementById("assignedTo").value = "";
    document.getElementById("priority").value = "";
    document.getElementById("deadline").value = "";
    document.getElementById("status").value = "Pending";
}

// Update task counts
function updateCounts() {
    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("pendingTasks").textContent =
        tasks.filter(t => t.status === "Pending").length;

    document.getElementById("progressTasks").textContent =
        tasks.filter(t => t.status === "In Progress").length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(t => t.status === "Completed").length;
}

// Set up page according to role
async function startPage() {
    if (userRole === "Admin") {
        await loadEmployees();
        document.querySelector(".task-form").style.display = "block";

        const assignedBy = document.getElementById("assignedBy");
        assignedBy.value = "Admin";
        assignedBy.disabled = true;
    } else {
        document.querySelector(".task-form").style.display = "none";
    }

    loadTasks();
}

startPage();
