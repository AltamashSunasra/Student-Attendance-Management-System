const express = require("express");
const router = express.Router();

const {
    getAllClasses,
    createClass,
    updateClass,
    deleteClass
} = require("../controllers/classController");


const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/authorizeRole");

// Get all classes (Admin only)
router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllClasses
);
// Create a new class (Admin only)
router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createClass
);


 // Update a class (Admin only)
router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateClass
);

// Delete a class (Admin only)
router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteClass
);

module.exports = router;