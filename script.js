
const API = "https://taskmanagement-backend-sj7b.onrender.com";

function signup() {

    let name = document.getElementById("name").value;
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    fetch(`${API}/signup`, {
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
        alert("Error connecting to backend!");
        console.log(error);
    });
}

function login(selectedRole) {

    let email = document.getElementById("loginEmail").value;
    let password = document.getElementById("loginPassword").value;

    fetch(`${API}/login`, {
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
    });
}

function forgotPassword() {

    let email = document.getElementById("forgotEmail").value;

    fetch(`${API}/forgot-password`, {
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
        alert("Error connecting to backend!");
        console.log(error);
    });
}
