
const express = require("express");
const router = express.Router();

const {
    getAllTeachers,
    createTeacher,
    updateTeacher,
    deleteTeacher
} = require("../controllers/teacherController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/authorizeRole");

// Get all teachers
router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllTeachers
);

// Create a new teacher
router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createTeacher
);

// Update an existing teacher
router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateTeacher
);

// Delete an existing teacher
router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteTeacher
);

module.exports = router;
