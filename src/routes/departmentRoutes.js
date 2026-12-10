
const express = require("express");

const router = express.Router();

const {
    getAllDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment
} = require("../controllers/departmentController");

const { authenticateToken } = require("../middleware/authMiddleware");

const { authorizeRole } = require("../middleware/authorizeRole");


// Get All Departments

router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllDepartments
);


// Create Department

router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createDepartment
);


// Update Department

router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateDepartment
);


// Delete Department

router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteDepartment
);


module.exports = router;
