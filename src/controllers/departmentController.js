
const pool = require("../config/db");


// Get All Departments

const getAllDepartments = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                id,
                department_name,
                department_code,
                created_at
            FROM departments
            ORDER BY department_name ASC
        `);

        res.status(200).json({
            message: "Departments fetched successfully",
            totalDepartments: result.rows.length,
            departments: result.rows
        });

    } catch (error) {

        console.error("Fetch Departments Error:", error);

        res.status(500).json({
            message: "Failed to fetch departments"
        });
    }
};


// Create Department

const createDepartment = async (req, res) => {

    const {
        department_name,
        department_code
    } = req.body;

    // Validate Department Details

    if (
        typeof department_name !== "string" ||
        typeof department_code !== "string"
    ) {
        return res.status(400).json({
            message: "Department name and code are required"
        });
    }

    const name = department_name.trim();
    const code = department_code.trim().toUpperCase();

    if (!name || !code) {
        return res.status(400).json({
            message: "Department name and code are required"
        });
    }

    if (name.length > 100 || code.length > 20) {
        return res.status(400).json({
            message: "Department name or code is too long"
        });
    }

    try {

        const result = await pool.query(`
            INSERT INTO departments
                (department_name, department_code)
            VALUES ($1, $2)
            RETURNING *
        `, [name, code]);

        res.status(201).json({
            message: "Department created successfully",
            department: result.rows[0]
        });

    } catch (error) {

        if (error.code === "23505") {

            return res.status(409).json({
                message: "Department name or code already exists"
            });
        }

        console.error("Create Department Error:", error);

        res.status(500).json({
            message: "Failed to create department"
        });
    }
};


// Update Department

const updateDepartment = async (req, res) => {

    const id = req.params.id;

    const {
        department_name,
        department_code
    } = req.body;

    // Validate Department ID

    if (
        !/^\d+$/.test(id) ||
        BigInt(id) <= 0n ||
        BigInt(id) > 9223372036854775807n
    ) {
        return res.status(400).json({
            message: "Invalid Department ID"
        });
    }

    // Validate Department Details

    if (
        typeof department_name !== "string" ||
        typeof department_code !== "string"
    ) {
        return res.status(400).json({
            message: "Department name and code are required"
        });
    }

    const name = department_name.trim();
    const code = department_code.trim().toUpperCase();

    if (!name || !code) {
        return res.status(400).json({
            message: "Department name and code are required"
        });
    }

    if (name.length > 100 || code.length > 20) {
        return res.status(400).json({
            message: "Department name or code is too long"
        });
    }

    try {

        const result = await pool.query(`
            UPDATE departments
            SET
                department_name = $1,
                department_code = $2
            WHERE id = $3
            RETURNING *
        `, [name, code, id]);

        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "Department not found"
            });
        }

        res.status(200).json({
            message: "Department updated successfully",
            department: result.rows[0]
        });

    } catch (error) {

        if (error.code === "23505") {

            return res.status(409).json({
                message: "Department name or code already exists"
            });
        }

        console.error("Update Department Error:", error);

        res.status(500).json({
            message: "Failed to update department"
        });
    }
};


// Delete Department

const deleteDepartment = async (req, res) => {

    const id = req.params.id;

    // Validate Department ID

    if (
        !/^\d+$/.test(id) ||
        BigInt(id) <= 0n ||
        BigInt(id) > 9223372036854775807n
    ) {
        return res.status(400).json({
            message: "Invalid Department ID"
        });
    }

    try {

        const result = await pool.query(`
            DELETE FROM departments
            WHERE id = $1
            RETURNING id
        `, [id]);

        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "Department not found"
            });
        }

        res.status(200).json({
            message: "Department deleted successfully"
        });

    } catch (error) {

        // Foreign Key Protection

        if (error.code === "23503") {

            return res.status(409).json({
                message: "Cannot delete this department because other records are linked to it"
            });
        }

        console.error("Delete Department Error:", error);

        res.status(500).json({
            message: "Failed to delete department"
        });
    }
};


module.exports = {
    getAllDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment
};
