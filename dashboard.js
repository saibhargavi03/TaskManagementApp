
const API = "https://taskmanagement-backend-sj7b.onrender.com";

const userId = sessionStorage.getItem("userId");
const userRole = sessionStorage.getItem("userRole");

if (!userId || !userRole) {
    alert("Please login first.");
    window.location.href = "index.html";
}

let tasks = [];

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
        let response = await fetch(url);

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

        let today = new Date().toLocaleDateString("en-CA");

        let upcomingTasks = tasks
            .filter(task =>
                task.due_date &&
                task.due_date >= today &&
                task.status !== "Completed"
            )
            .sort((a, b) =>
                a.due_date.localeCompare(b.due_date)
            );

        if (upcomingTasks.length === 0) {
            deadlineContainer.textContent = "No upcoming deadlines.";
        }

        upcomingTasks.forEach(task => {

            deadlineContainer.innerHTML += `
                <div class="deadline">
                    <strong>${task.title}</strong>
                    <p>Due Date: ${task.due_date}</p>
                </div>
            `;
        });

    } catch (error) {
        console.log(error);
        alert("Unable to load dashboard tasks.");
    }
}

showGreeting();
switchPortal();
loadDashboard();
