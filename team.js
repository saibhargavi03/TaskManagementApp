
const API = "https://https://task-management-app-five-pi.vercel.app";

window.teamUserRole = sessionStorage.getItem("userRole");

if (!sessionStorage.getItem("userId") || window.teamUserRole !== "Admin") {
    alert("Only Admin can access Team Progress.");
    window.location.href = "dashboard.html";
}

async function fetchWithRetry(url) {

    for (let attempt = 1; attempt <= 3; attempt++) {

        try {
            let response = await fetch(url);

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

async function loadTeamProgress() {

    let teamMembers = document.getElementById("teamMembers");

    teamMembers.innerHTML = "";

    try {

        let response = await fetchWithRetry(`${API}/tasks`);

        if (!response.ok) {
            throw new Error("Unable to fetch tasks.");
        }

        let data = await response.json();

        let tasks = data.tasks || [];

        console.log("Team tasks:", tasks);

        let totalTasks = tasks.length;

        let completedTasks = tasks.filter(
            task => task.status === "Completed"
        ).length;

        let inProgressTasks = tasks.filter(
            task => task.status === "In Progress"
        ).length;

        let remainingTasks = totalTasks - completedTasks;

        let overallProgress = totalTasks === 0 ? 0 :
            Math.round(
                ((completedTasks * 100) + (inProgressTasks * 50)) / totalTasks
            );

        document.getElementById("overallProgress").textContent =
            overallProgress + "%";

        document.getElementById("completedCount").textContent =
            completedTasks;

        document.getElementById("remainingCount").textContent =
            remainingTasks;

        let circle = document.getElementById("overallCircle");

        let circumference = 408.4;

        circle.setAttribute(
            "stroke-dashoffset",
            circumference - (overallProgress / 100) * circumference
        );

        let members = {};

        tasks.forEach(function(task) {

            let name = task.employee;

            if (!name) return;

            if (!members[name]) {
                members[name] = [];
            }

            members[name].push(task);
        });

        if (Object.keys(members).length === 0) {
            teamMembers.innerHTML = "No employee tasks available.";
            return;
        }

        for (let name in members) {

            let memberTasks = members[name];

            let total = memberTasks.length;

            let completed = memberTasks.filter(
                task => task.status === "Completed"
            ).length;

            let pending = memberTasks.filter(
                task => task.status === "Pending"
            ).length;

            let inProgress = memberTasks.filter(
                task => task.status === "In Progress"
            ).length;

            let progress = Math.round(
                ((completed * 100) + (inProgress * 50)) / total
            );

            let circumference = 326.7;

            let offset = circumference - (progress / 100) * circumference;

            teamMembers.innerHTML += `
                <div class="member-card">
                    <h3>${name}</h3>

                    <svg width="130" height="130">
                        <circle cx="65" cy="65" r="52"
                            fill="none" stroke="#dce5ee" stroke-width="10"/>

                        <circle cx="65" cy="65" r="52"
                            fill="none" stroke="#087f8c" stroke-width="10"
                            stroke-dasharray="${circumference}"
                            stroke-dashoffset="${offset}"
                            stroke-linecap="round"
                            transform="rotate(-90 65 65)"/>

                        <text x="65" y="72"
                            text-anchor="middle" font-size="21"
                            font-weight="bold" fill="#17365d">${progress}%</text>
                    </svg>

                    <p>Total Tasks: ${total}</p>
                    <p>Completed: ${completed}</p>
                    <p>Pending: ${pending}</p>
                    <p>In Progress: ${inProgress}</p>
                </div>
            `;
        }

    } catch (error) {

        console.log("Team Progress Error:", error);

        teamMembers.innerHTML = error.message;
    }
}

loadTeamProgress();
