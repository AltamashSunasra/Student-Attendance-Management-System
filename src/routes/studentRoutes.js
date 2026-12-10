const express = require("express");
const router = express.Router();

const {
    getAllStudents,
    createStudent,
    updateStudent,
    deleteStudent
} = require("../controllers/studentController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/authorizeRole");

// Get all students
router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllStudents
);

// Create a new student
router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createStudent
);

// Update an existing student
router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateStudent
);
// Delete an existing student (Admin only)
router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteStudent
);

module.exports = router;