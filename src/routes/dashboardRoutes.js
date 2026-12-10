const express = require("express");
const router = express.Router();

const { getDashboardStats } = require("../controllers/dashboardController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/authorizeRole");

router.get(
    "/stats",
    authenticateToken,
    authorizeRole("admin"),
    getDashboardStats
);

module.exports = router;