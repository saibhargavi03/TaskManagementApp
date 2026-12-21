
const userId = sessionStorage.getItem("userId");

if (!userId) {
    alert("Please login first.");
    window.location.href = "index.html";
}

const API = "https://taskmanagement-backend-sj7b.onrender.com";

let userRole = "";

async function loadDailyProgress() {
    try {
        const profileResponse = await fetch(`${API}/profile/${userId}`);
        const profile = await profileResponse.json();

        userRole = profile.role;

        if (userRole === "Admin") {
            document.getElementById("employeeForm").style.display = "none";
            document.getElementById("historyTitle").textContent =
                "All Employee Progress Reports";

            document.getElementById("teamLink").style.display = "block";

            await loadAdminReports();
        } else {
            document.getElementById("teamLink").style.display = "none";

            await loadEmployeeTasks();
            await loadEmployeeReports();
        }

    } catch (error) {
        alert("Unable to load Daily Progress.");
        console.error(error);
    }
}

async function loadEmployeeTasks() {
    const response = await fetch(`${API}/tasks/${userId}`);
    const data = await response.json();

    const taskSelect = document.getElementById("taskSelect");

    taskSelect.innerHTML = '<option value="">Select Task</option>';

    data.tasks.forEach(task => {
        const option = document.createElement("option");
        option.value = task.id;
        option.textContent = task.title;
        taskSelect.appendChild(option);
    });
}

async function submitProgress() {
    const taskId = document.getElementById("taskSelect").value;
    const description = document.getElementById("workDescription").value.trim();

    if (!taskId || !description) {
        alert("Please select a task and enter your work description.");
        return;
    }

    try {
        const response = await fetch(`${API}/daily-progress`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                employee_id: Number(userId),
                task_id: Number(taskId),
                description: description
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        alert(data.message);

        document.getElementById("workDescription").value = "";
        document.getElementById("taskSelect").value = "";

        await loadEmployeeReports();

    } catch (error) {
        alert("Unable to submit progress.");
        console.error(error);
    }
}

async function loadEmployeeReports() {
    const response = await fetch(`${API}/daily-progress/${userId}`);
    const data = await response.json();

    displayReports(data.reports, false);
}

async function loadAdminReports() {
    const response = await fetch(`${API}/admin/daily-progress/${userId}`);
    const data = await response.json();

    displayReports(data.reports, true);
}

function displayReports(reports, isAdmin) {
    const table = document.getElementById("progressTable");

    table.innerHTML = "";

    if (reports.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="4">No progress reports available.</td>
            </tr>
        `;
        return;
    }

    reports.forEach(report => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${report.task}</td>
            <td>${isAdmin ? report.employee : "You"}</td>
            <td>${report.date}</td>
            <td>${report.description}</td>
        `;

        table.appendChild(row);
    });
}

loadDailyProgress();
