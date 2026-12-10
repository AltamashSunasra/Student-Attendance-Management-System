
const message = document.getElementById("dashboardMessage");

async function loadDashboard() {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
        window.location.href = "/login.html";
        return;
    }

    try {
        const response = await fetch("/api/dashboard/stats", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            sessionStorage.removeItem("adminToken");
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to load dashboard");
        }

        document.getElementById("totalStudents").textContent =
            data.statistics.totalStudents;

        document.getElementById("totalTeachers").textContent =
            data.statistics.totalTeachers;

        document.getElementById("totalClasses").textContent =
            data.statistics.totalClasses;

        document.getElementById("totalAttendance").textContent =
            data.statistics.totalAttendanceRecords;

        message.textContent = "Dashboard loaded successfully.";

    } catch (error) {
        message.textContent = error.message;
    }
}

document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("adminToken");
    window.location.href = "/login.html";
});

loadDashboard();
