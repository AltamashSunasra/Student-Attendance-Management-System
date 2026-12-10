
const express = require("express");
const router = express.Router();

const {
    getAllAttendance,
    createAttendance,
    updateAttendance,
    deleteAttendance
} = require("../controllers/attendanceController");
const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/authorizeRole");

// Get all attendance records (Admin only)
router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    getAllAttendance
);

// Mark student attendance (Admin only)
router.post(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    createAttendance
);

// Update attendance record (Admin only)
router.put(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    updateAttendance
);

// Delete attendance record (Admin only)
router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    deleteAttendance
);
module.exports = router;
