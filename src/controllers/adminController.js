const pool = require("../config/db");
const bcrypt = require("bcryptjs");

const createAdmin = async (req, res) => {
    let client;

    try {
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 12) {
            return res.status(400).json({
                message: "Password must be at least 12 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        client = await pool.connect();

        await client.query("BEGIN");

        // Prevent simultaneous admin setup requests
        await client.query("LOCK TABLE admins IN EXCLUSIVE MODE");

        const existingAdmin = await client.query(
            "SELECT id FROM admins LIMIT 1"
        );

        if (existingAdmin.rows.length > 0) {
            await client.query("ROLLBACK");

            return res.status(403).json({
                message: "Admin setup is already completed"
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await client.query(
            `INSERT INTO admins (full_name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, full_name, email`,
            [full_name.trim(), normalizedEmail, passwordHash]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            message: "Admin created successfully",
            admin: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Admin creation error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
module.exports = { createAdmin };