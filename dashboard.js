
const API = "https://https://task-management-app-five-pi.vercel.app";

const userId = sessionStorage.getItem("userId");
const userRole = sessionStorage.getItem("userRole");

if (!userId || !userRole) {
    alert("Please login first.");
    window.location.href = "index.html";
}

let tasks = [];

async function fetchWithRetry(url) {

    for (let attempt = 1; attempt <= 3; attempt++) {

        try {
            let response = await fetch(url);

            if ([502, 503, 504].includes(response.status)) {

                if (attempt === 3) {
                    throw new Error("Server is busy. Please try again in a moment.");
                }

                await new Promise(resolve => setTimeout(resolve, 2000));
                continue;
            }

            return response;

        } catch (error) {

            if (attempt === 3) {
                throw new Error("Server is busy. Please try again in a moment.");
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
}

function showGreeting() {

    let hour = new Date().getHours();
    let greeting = "";

    if (hour < 12) {
        greeting = "Good Morning!";
    } else if (hour < 17) {
        greeting = "Good Afternoon!";
    } else {
        greeting = "Good Evening!";
    }

    document.getElementById("greeting").textContent = greeting;
}

function switchPortal() {

    document.getElementById("portalLabel").textContent =
        userRole + " Portal";

    if (userRole === "Admin") {
        document.getElementById("teamLink").style.display = "block";
    } else {
        document.getElementById("teamLink").style.display = "none";
    }
}

async function loadDashboard() {

    let url = userRole === "Admin"
        ? `${API}/tasks`
        : `${API}/tasks/${userId}`;

    try {

        let response = await fetchWithRetry(url);

        if (!response.ok) {
            throw new Error("Unable to fetch tasks.");
        }

        let data = await response.json();

        tasks = data.tasks || [];

        document.getElementById("totalTasks").textContent = tasks.length;

        document.getElementById("pendingTasks").textContent =
            tasks.filter(task => task.status === "Pending").length;

        document.getElementById("progressTasks").textContent =
            tasks.filter(task => task.status === "In Progress").length;

        document.getElementById("completedTasks").textContent =
            tasks.filter(task => task.status === "Completed").length;

        let table = document.getElementById("recentTasks");

        table.innerHTML = "";

        if (tasks.length === 0) {
            table.innerHTML =
                "<tr><td colspan='3'>No tasks available.</td></tr>";
        }

        tasks.slice().reverse().slice(0, 5).forEach(task => {

            let statusClass = "pending";

            if (task.status === "Completed") {
                statusClass = "completed";
            } else if (task.status === "In Progress") {
                statusClass = "progress";
            }

            table.innerHTML += `
                <tr>
                    <td>${task.title}</td>
                    <td>${userRole === "Admin" ? task.employee : "You"}</td>
                    <td>
                        <span class="status ${statusClass}">
                            ${task.status}
                        </span>
                    </td>
                </tr>
            `;
        });

        let deadlineContainer =
            document.getElementById("upcomingDeadlines");

        deadlineContainer.innerHTML = "";

        console.log("All task statuses:", tasks.map(task => task.status));

        let upcomingTasks = tasks
            .filter(task =>
                task.status === "Pending" ||
                task.status === "In Progress"
            )
            .sort((a, b) =>
                (a.due_date || "").localeCompare(b.due_date || "")
            );

        console.log("Tasks selected for deadlines:", upcomingTasks);

        if (upcomingTasks.length === 0) {
            deadlineContainer.textContent = "No upcoming deadlines.";
        }

        upcomingTasks.forEach(task => {

            deadlineContainer.innerHTML += `
                <div class="deadline">
                    <strong>${task.title}</strong>
                    <p>Due Date: ${task.due_date || "Not assigned"}</p>
                    <p>Status: ${task.status}</p>
                </div>
            `;
        });

    } catch (error) {

        console.log(error);
        alert(error.message);
    }
}

showGreeting();
switchPortal();
loadDashboard();
