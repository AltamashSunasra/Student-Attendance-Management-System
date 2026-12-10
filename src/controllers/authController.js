const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const { generateToken } = require("../config/auth");

const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        // Check required fields
        if (!email || !password || !role) {
            return res.status(400).json({
                message: "Email, password and role are required"
            });
        }

        // Validate role
        const allowedRoles = ["admin", "teacher", "student"];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        // Find user in the correct table
        const table = {
            admin: "admins",
            teacher: "teachers",
            student: "students"
        }[role];

        const result = await pool.query(
            `SELECT id, full_name, email, password_hash
             FROM ${table}
             WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        // Compare password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate login token
        const token = generateToken({
            id: user.id,
            email: user.email,
            role: role
        });

        return res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                id: user.id,
                name: user.full_name,
                email: user.email,
                role: role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = { login };