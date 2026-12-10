
require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const pool = require("./src/config/db");
const authRoutes = require("./src/routes/authRoutes");
const adminRoutes = require("./src/routes/adminRoutes");
const { authenticateToken } = require("./src/middleware/authMiddleware");
const { authorizeRole } = require("./src/middleware/authorizeRole");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const studentRoutes = require("./src/routes/studentRoutes");
const classRoutes = require("./src/routes/classRoutes");
const subjectRoutes = require("./src/routes/subjectRoutes");
const classSubjectRoutes = require("./src/routes/classSubjectRoutes");
const assignmentRoutes = require("./src/routes/assignmentRoutes");
const departmentRoutes = require("./src/routes/departmentRoutes");
const teacherRoutes = require("./src/routes/teacherRoutes");
const attendanceRoutes = require("./src/routes/attendanceRoutes");

const app = express();

const PORT = process.env.PORT || 3000;

// Security headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                upgradeInsecureRequests: null
            }
        }
    })
);

// Read JSON data
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/class-subjects", classSubjectRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/attendance", attendanceRoutes);

// Read form data
app.use(express.urlencoded({ extended: true }));

// Serve frontend files
app.use(express.static("public"));

// Health check route
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        message: "Student Attendance Management System is running"
    });
});
// Database connection test
app.get("/db-test", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT NOW() AS current_time"
        );

        res.json({
            status: "success",
            message: "Supabase database connected successfully",
            databaseTime: result.rows[0].current_time
        });

    } catch (error) {
        console.error("Database connection failed:", error.message);

        res.status(500).json({
            status: "error",
            message: "Database connection failed"
        });
    }
});
app.get("/api/auth/test-protected", authenticateToken, (req, res) => {
    res.json({
        message: "Authentication successful",
        user: req.user
    });
});
app.get(
    "/api/admin/test-role",
    authenticateToken,
    authorizeRole("admin"),
    (req, res) => {
        res.json({
            message: "Admin authorization successful",
            role: req.user.role
        });
    }
);
// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
