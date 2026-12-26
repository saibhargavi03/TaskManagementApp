
const API = "https://taskmanagement-backend-sj7b.onrender.com";

async function fetchWithRetry(url, options) {

    for (let attempt = 1; attempt <= 3; attempt++) {

        let response;

        try {
            response = await fetch(url, options);
        } catch (error) {

            if (attempt === 3) {
                throw new Error("Server is busy. Please try again in a moment.");
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
        }

        if ([502, 503, 504].includes(response.status)) {

            if (attempt === 3) {
                throw new Error("Server is busy. Please try again in a moment.");
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
        }

        return response;
    }
}


function signup() {

    let name = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    fetchWithRetry(`${API}/signup`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            name: name,
            email: email,
            password: password
        })
    })
    .then(response => response.text())
    .then(data => {
        alert(data);
    })
    .catch(error => {
        alert(error.message);
        console.log(error);
    });
}


function login(selectedRole) {

    let email = document.getElementById("loginEmail").value;
    let password = document.getElementById("loginPassword").value;

    fetchWithRetry(`${API}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: email,
            password: password
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.text().then(data => {
                throw new Error(data);
            });
        }

        return response.json();
    })
    .then(data => {

        if (data.role !== selectedRole) {
            throw new Error("Access denied! Please select the correct portal.");
        }

        sessionStorage.setItem("userId", data.id);
        sessionStorage.setItem("userRole", data.role);

        alert("Login Successful!");

        window.location.href = "dashboard.html";
    })
    .catch(error => {
        alert(error.message);
        console.log(error);
    });
}


function forgotPassword() {

    let email = document.getElementById("forgotEmail").value;

    fetchWithRetry(`${API}/forgot-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: email
        })
    })
    .then(response => response.text())
    .then(data => {
        alert(data);
    })
    .catch(error => {
        alert(error.message);
        console.log(error);
    });
}
