
// Subject Management Routes

const express = require("express");
const router = express.Router();

const {
    getAllSubjects,
    createSubject,
    updateSubject,
    deleteSubject
} = require("../controllers/subjectController");

const {
    authenticateToken
} = require("../middleware/authMiddleware");

const {
    authorizeRole
} = require("../middleware/authorizeRole");


// Get All Subjects
router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllSubjects
);


// Add New Subject
router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createSubject
);

// Update Subject
router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateSubject
);

// Delete Subject
router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteSubject
);

module.exports = router;
