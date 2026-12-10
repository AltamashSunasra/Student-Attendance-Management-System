
const express = require("express");

const router = express.Router();

const {
    getAllAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment
} = require("../controllers/assignmentController");

const {
    authenticateToken
} = require("../middleware/authMiddleware");

const {
    authorizeRole
} = require("../middleware/authorizeRole");


// Get All Assignments

router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllAssignments
);


// Create Assignment

router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createAssignment
);


// Update Assignment

router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateAssignment
);


// Delete Assignment

router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteAssignment
);


module.exports = router;
