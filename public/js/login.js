
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const role = document.getElementById("role").value;
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "Logging in...";

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password,
                role
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        if (data.user.role !== "admin") {
            throw new Error("Teacher and Student dashboards are not ready yet.");
        }

        sessionStorage.setItem("adminToken", data.token);

        loginMessage.textContent = "Login successful! Redirecting...";

        window.location.href = "/admin-dashboard.html";

    } catch (error) {
        loginMessage.textContent = error.message;
    }
});


// =========================================
// Show / Hide Password
// =========================================

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const passwordEyeIcon = document.getElementById("passwordEyeIcon");

togglePassword.addEventListener("click", () => {

    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    const buttonLabel = isHidden
        ? "Hide password"
        : "Show password";

    togglePassword.setAttribute("aria-label", buttonLabel);
    togglePassword.title = buttonLabel;

    if (isHidden) {

        // Eye Off Icon

        passwordEyeIcon.innerHTML = `
            <path d="M3 3l18 18"/>
            <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7"/>
            <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5
                     c6.4 0 10 7 10 7
                     a17 17 0 0 1-3.1 3.9"/>
            <path d="M6.6 6.6C3.7 8.5 2 12 2 12
                     s3.6 7 10 7
                     a10 10 0 0 0 5.4-1.6"/>
        `;

    } else {

        // Eye Icon

        passwordEyeIcon.innerHTML = `
            <path d="M2 12s3.6-7 10-7 10 7 10 7
                     -3.6 7-10 7-10-7-10-7Z"/>
            <circle cx="12" cy="12" r="3"/>
        `;
    }
});
