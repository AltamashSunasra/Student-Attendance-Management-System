const express = require("express");

const router = express.Router();

// One-time Admin Setup is disabled
router.post("/setup", (req, res) => {
    return res.status(410).json({
        message: "Admin setup is disabled"
    });
});

module.exports = router;