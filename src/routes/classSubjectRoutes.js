// Class-Subject Mapping Routes

const express = require("express");

const router = express.Router();


// Import Controller Functions
const {
    getAllClassSubjects,
    createClassSubject,
    deleteClassSubject
} = require("../controllers/classSubjectController");


// Import Authentication Middleware
const {
    authenticateToken
} = require("../middleware/authMiddleware");


// Import Role Authorization Middleware
const {
    authorizeRole
} = require("../middleware/authorizeRole");


// Protect All Class-Subject Routes
router.use(
    authenticateToken,
    authorizeRole("admin")
);


// Get All Class-Subject Mappings
router.get("/", getAllClassSubjects);


// Assign Subject to Class
router.post("/", createClassSubject);


// Remove Subject from Class
router.delete("/:id", deleteClassSubject);


// Export Router
module.exports = router;