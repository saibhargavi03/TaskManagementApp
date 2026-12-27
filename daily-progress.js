
const userId = sessionStorage.getItem("userId");

if (!userId) {
    alert("Please login first.");
    window.location.href = "index.html";
}

const API = "https://https://task-management-app-five-pi.vercel.app";

let userRole = "";

async function fetchWithRetry(url, options = {}) {

    for (let attempt = 1; attempt <= 3; attempt++) {

        try {
            const response = await fetch(url, options);

            if ([502, 503, 504].includes(response.status)) {

                if (attempt === 3) {
                    throw new Error("Server is busy. Please try again.");
                }

                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }

            return response;

        } catch (error) {

            if (attempt === 3) {
                throw new Error("Server connection failed. Please try again.");
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
}

async function loadDailyProgress() {

    try {
        const profileResponse = await fetchWithRetry(`${API}/profile/${userId}`);

        if (!profileResponse.ok) {
            throw new Error("Unable to load profile.");
        }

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
        alert(error.message || "Unable to load Daily Progress.");
        console.error(error);
    }
}

async function loadEmployeeTasks() {

    const response = await fetchWithRetry(`${API}/tasks/${userId}`);

    if (!response.ok) {
        throw new Error("Unable to load employee tasks.");
    }

    const data = await response.json();

    const taskSelect = document.getElementById("taskSelect");

    taskSelect.innerHTML = '<option value="">Select Task</option>';

    (data.tasks || []).forEach(task => {

        const option = document.createElement("option");

        option.value = task.id;
        option.textContent = task.title;

        taskSelect.appendChild(option);
    });
}

async function submitProgress() {

    const taskId = document.getElementById("taskSelect").value;

    const description =
        document.getElementById("workDescription").value.trim();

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
            alert(data.message || "Unable to submit progress.");
            return;
        }

        alert(data.message);

        document.getElementById("workDescription").value = "";
        document.getElementById("taskSelect").value = "";

        await loadEmployeeReports();

    } catch (error) {
        alert(error.message || "Unable to submit progress.");
        console.error(error);
    }
}

async function loadEmployeeReports() {

    const response = await fetchWithRetry(`${API}/daily-progress/${userId}`);

    if (!response.ok) {
        throw new Error("Unable to load progress reports.");
    }

    const data = await response.json();

    displayReports(data.reports || [], false);
}

async function loadAdminReports() {

    const response = await fetchWithRetry(`${API}/admin/daily-progress/${userId}`);

    if (!response.ok) {
        throw new Error("Unable to load employee reports.");
    }

    const data = await response.json();

    displayReports(data.reports || [], true);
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
