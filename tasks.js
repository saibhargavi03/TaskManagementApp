const API = "https://task-management-app-five-pi.vercel.app";

const userId = sessionStorage.getItem("userId");
const userRole = sessionStorage.getItem("userRole");

let tasks = [];
let employees = [];
let editId = null;

if (!userId || !userRole) {
    alert("Please login first.");
    window.location.href = "index.html";
}

async function fetchWithRetry(url, options = {}) {

    for (let i = 1; i <= 3; i++) {

        try {
            let response = await fetch(url, options);

            if ([502, 503, 504].includes(response.status) && !options.method && i < 3) {
                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }

            if ([502, 503, 504].includes(response.status)) {
                throw new Error("Server is busy. Please try again.");
            }

            return response;

        } catch (error) {

            if (i === 3 || options.method) {
                throw new Error("Server connection failed. Please try again.");
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
}

async function loadEmployees() {

    try {
        const response = await fetchWithRetry(API + "/employees");

        if (!response.ok) {
            throw new Error("Unable to load employees.");
        }

        const data = await response.json();
        employees = data.employees || [];

        const dropdown = document.getElementById("assignedTo");

        dropdown.innerHTML = '<option value="">Select Employee</option>';

        employees.forEach(e => {
            dropdown.innerHTML += `<option value="${e.id}">${e.name}</option>`;
        });

    } catch (error) {
        alert(error.message);
    }
}

async function loadTasks() {

    try {
        const url = userRole === "Admin"
            ? API + "/tasks"
            : API + "/tasks/" + userId;

        const response = await fetchWithRetry(url);

        if (!response.ok) {
            throw new Error("Unable to load tasks.");
        }

        const data = await response.json();

        tasks = data.tasks || [];

        displayTasks();

    } catch (error) {
        alert(error.message);
    }
}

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

    const task = {
        user_id: userId,
        assigned_by: userId,
        assigned_to: assignedTo,
        title,
        description: editId
            ? tasks.find(t => t.id === editId).description
            : "",
        priority,
        due_date: deadline,
        status
    };

    try {

        const url = editId
            ? API + "/tasks/" + editId
            : API + "/tasks";

        const response = await fetch(url, {
            method: editId ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(task)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save task.");
        }

        alert(data.message);

        editId = null;

        clearForm();

        document.querySelector(".task-form button").textContent = "Add Task";

        loadTasks();

    } catch (error) {
        alert(error.message || "Server connection failed. Please try again.");
    }
}

function displayTasks() {

    const table = document.getElementById("taskTable");
    table.innerHTML = "";

    if (!tasks.length) {
        table.innerHTML = "<tr><td colspan='6'>No tasks available.</td></tr>";
    }

    tasks.forEach(task => {

        const statusClass = task.status === "Completed"
            ? "completed"
            : task.status === "In Progress"
                ? "in-progress"
                : "pending";

        const actions = userRole === "Admin"
            ? `<button onclick="editTask(${task.id})">Edit</button>
               <button onclick="deleteTask(${task.id})">Delete</button>`
            : `<select id="status-${task.id}">
                 <option ${task.status === "Pending" ? "selected" : ""}>Pending</option>
                 <option ${task.status === "In Progress" ? "selected" : ""}>In Progress</option>
                 <option ${task.status === "Completed" ? "selected" : ""}>Completed</option>
               </select>
               <button onclick="updateStatus(${task.id})">Update</button>`;

        table.innerHTML += `
            <tr>
                <td>${task.title}</td>
                <td>${userRole === "Admin" ? (task.assigned_by ? "Admin" : "—") : "Admin"}</td>
                <td>${task.employee || "You"}</td>
                <td>${task.priority}</td>
                <td>${task.due_date}</td>
                <td>
                    <span class="${statusClass}">${task.status}</span>
                    <br><br>
                    ${actions}
                </td>
            </tr>`;
    });

    updateCounts();
}

function editTask(id) {

    const task = tasks.find(t => t.id === id);

    if (!task.assigned_to) {
        alert("Task assignment ID is missing.");
        return;
    }

    document.getElementById("taskName").value = task.title;
    document.getElementById("priority").value = task.priority;
    document.getElementById("deadline").value = task.due_date;
    document.getElementById("status").value = task.status;
    document.getElementById("assignedTo").value = task.assigned_to;

    editId = id;

    document.querySelector(".task-form button").textContent = "Update Task";
}

async function updateStatus(id) {

    try {

        const response = await fetch(API + "/tasks/" + id, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                user_id: userId,
                status: document.getElementById("status-" + id).value
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to update task.");
        }

        alert(data.message);

        loadTasks();

    } catch (error) {
        alert(error.message || "Server connection failed. Please try again.");
    }
}

async function deleteTask(id) {

    if (!confirm("Are you sure you want to delete this task?")) return;

    try {

        const response = await fetch(API + "/tasks/" + id, {
            method: "DELETE",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({user_id: userId})
        });

        const result = await response.text();

        let data = {};

        try {
            data = JSON.parse(result);
        } catch {
            console.log("Non-JSON server response:", result);
            throw new Error("Server returned an unexpected response. Status: " + response.status);
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to delete task.");
        }

        alert(data.message || "Task deleted successfully.");

        await loadTasks();

    } catch (error) {
        console.log("Delete error:", error);
        alert(error.message || "Unable to delete task. Please try again.");
    }
}

function clearForm() {

    document.getElementById("taskName").value = "";
    document.getElementById("assignedBy").value = "";
    document.getElementById("assignedTo").value = "";
    document.getElementById("priority").value = "";
    document.getElementById("deadline").value = "";
    document.getElementById("status").value = "Pending";
}

function updateCounts() {

    document.getElementById("totalTasks").textContent = tasks.length;

    document.getElementById("pendingTasks").textContent =
        tasks.filter(t => t.status === "Pending").length;

    document.getElementById("progressTasks").textContent =
        tasks.filter(t => t.status === "In Progress").length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(t => t.status === "Completed").length;
}

async function startPage() {

    if (userRole === "Admin") {

        document.querySelector(".task-form").style.display = "block";

        const assignedBy = document.getElementById("assignedBy");
        assignedBy.value = "Admin";
        assignedBy.disabled = true;

        await Promise.all([
            loadEmployees(),
            loadTasks()
        ]);

    } else {

        document.querySelector(".task-form").style.display = "none";

        await loadTasks();
    }
}

startPage();