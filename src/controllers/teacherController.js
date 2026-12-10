
const pool = require("../config/db");
const bcrypt = require("bcryptjs");


// Validate BIGINT ID
const isValidId = (value) => {

    if (
        typeof value !== "string" &&
        typeof value !== "number"
    ) {
        return false;
    }

    if (
        typeof value === "number" &&
        !Number.isSafeInteger(value)
    ) {
        return false;
    }

    return (
        /^[1-9]\d*$/.test(String(value)) &&
        BigInt(value) <= 9223372036854775807n
    );
};


// Validate Teacher Details
const validateTeacherDetails = (
    full_name,
    email,
    employee_id
) => {

    if (
        typeof full_name !== "string" ||
        full_name.trim().length < 2 ||
        full_name.trim().length > 100 ||
        typeof email !== "string" ||
        !email.trim() ||
        typeof employee_id !== "string" ||
        !employee_id.trim() ||
        employee_id.trim().length > 50
    ) {
        return {
            error: "Please enter all required details correctly."
        };
    }

    const normalizedName = full_name.trim();

    const normalizedEmail =
        email.trim().toLowerCase();

    const normalizedEmployeeId =
        employee_id.trim().toUpperCase();

    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
        return {
            error: "Please enter a valid email address."
        };
    }

    if (normalizedEmployeeId.length > 50) {
        return {
            error: "Employee ID must not exceed 50 characters."
        };
    }

    return {
        full_name: normalizedName,
        email: normalizedEmail,
        employee_id: normalizedEmployeeId
    };
};


// Handle Duplicate Errors
const handleDuplicateError = (error, res) => {

    if (
        error.constraint === "teachers_email_key" ||
        error.constraint === "unique_teacher_email_ci"
    ) {
        return res.status(409).json({
            message: "This email is already registered."
        });
    }

    if (
        error.constraint === "teachers_employee_id_key" ||
        error.constraint === "unique_teacher_employee_id_ci"
    ) {
        return res.status(409).json({
            message: "This employee ID is already registered."
        });
    }

    return res.status(409).json({
        message: "Duplicate teacher details."
    });
};


// Get All Teachers
const getAllTeachers = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                id,
                full_name,
                email,
                employee_id
            FROM teachers
            ORDER BY
                UPPER(TRIM(employee_id)) ASC,
                id ASC
        `);

        res.status(200).json({
            message: "Teachers fetched successfully",
            totalTeachers: result.rows.length,
            teachers: result.rows
        });

    } catch (error) {

        console.error(
            "Get teachers error:",
            error.message
        );

        res.status(500).json({
            message: "Unable to fetch teachers"
        });
    }
};


// Create New Teacher
const createTeacher = async (req, res) => {

    try {

        const {
            full_name,
            email,
            employee_id,
            password
        } = req.body || {};

        const details = validateTeacherDetails(
            full_name,
            email,
            employee_id
        );

        if (details.error) {

            return res.status(400).json({
                message: details.error
            });
        }

        // Password Validation
        if (
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters and must not exceed 72 bytes."
            });
        }

        // Check Duplicate Email
        const emailExists = await pool.query(
            `SELECT id
             FROM teachers
             WHERE LOWER(TRIM(email)) = $1
             LIMIT 1`,
            [details.email]
        );

        if (emailExists.rows.length > 0) {

            return res.status(409).json({
                message: "This email is already registered."
            });
        }

        // Check Duplicate Employee ID
        const employeeExists = await pool.query(
            `SELECT id
             FROM teachers
             WHERE UPPER(TRIM(employee_id)) = $1
             LIMIT 1`,
            [details.employee_id]
        );

        if (employeeExists.rows.length > 0) {

            return res.status(409).json({
                message: "This employee ID is already registered."
            });
        }

        // Secure Password Hashing
        const passwordHash = await bcrypt.hash(
            password,
            12
        );

        // Insert Teacher
        const result = await pool.query(
            `INSERT INTO teachers
                (
                    full_name,
                    email,
                    employee_id,
                    password_hash
                )
             VALUES ($1, $2, $3, $4)
             RETURNING
                id,
                full_name,
                email,
                employee_id`,
            [
                details.full_name,
                details.email,
                details.employee_id,
                passwordHash
            ]
        );

        res.status(201).json({
            message: "Teacher created successfully",
            teacher: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create teacher error:",
            error.message
        );

        if (error.code === "23505") {
            return handleDuplicateError(error, res);
        }

        res.status(500).json({
            message: "Unable to create teacher"
        });
    }
};


// Update Existing Teacher
const updateTeacher = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            full_name,
            email,
            employee_id
        } = req.body || {};

        // Validate Teacher ID
        if (!isValidId(id)) {

            return res.status(400).json({
                message: "Invalid teacher ID."
            });
        }

        // Validate Teacher Details
        const details = validateTeacherDetails(
            full_name,
            email,
            employee_id
        );

        if (details.error) {

            return res.status(400).json({
                message: details.error
            });
        }

        // Check Teacher Exists
        const teacherExists = await pool.query(
            `SELECT id
             FROM teachers
             WHERE id = $1`,
            [id]
        );

        if (teacherExists.rows.length === 0) {

            return res.status(404).json({
                message: "Teacher not found."
            });
        }

        // Check Duplicate Email
        const emailExists = await pool.query(
            `SELECT id
             FROM teachers
             WHERE LOWER(TRIM(email)) = $1
             AND id <> $2
             LIMIT 1`,
            [
                details.email,
                id
            ]
        );

        if (emailExists.rows.length > 0) {

            return res.status(409).json({
                message: "This email belongs to another teacher."
            });
        }

        // Check Duplicate Employee ID
        const employeeExists = await pool.query(
            `SELECT id
             FROM teachers
             WHERE UPPER(TRIM(employee_id)) = $1
             AND id <> $2
             LIMIT 1`,
            [
                details.employee_id,
                id
            ]
        );

        if (employeeExists.rows.length > 0) {

            return res.status(409).json({
                message: "This employee ID belongs to another teacher."
            });
        }

        // Update Teacher Details
        const result = await pool.query(
            `UPDATE teachers
             SET
                full_name = $1,
                email = $2,
                employee_id = $3
             WHERE id = $4
             RETURNING
                id,
                full_name,
                email,
                employee_id`,
            [
                details.full_name,
                details.email,
                details.employee_id,
                id
            ]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "Teacher not found."
            });
        }

        res.status(200).json({
            message: "Teacher updated successfully",
            teacher: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Update teacher error:",
            error.message
        );

        if (error.code === "23505") {
            return handleDuplicateError(error, res);
        }

        res.status(500).json({
            message: "Unable to update teacher"
        });
    }
};


// Delete Existing Teacher
const deleteTeacher = async (req, res) => {

    try {

        const { id } = req.params;

        // Validate Teacher ID
        if (!isValidId(id)) {

            return res.status(400).json({
                message: "Invalid teacher ID."
            });
        }

        // Check Teacher Exists
        const teacherExists = await pool.query(
            `SELECT id
             FROM teachers
             WHERE id = $1`,
            [id]
        );

        if (teacherExists.rows.length === 0) {

            return res.status(404).json({
                message: "Teacher not found."
            });
        }

        // Check Linked Records
        const linkedRecords = await pool.query(
            `SELECT

                EXISTS (
                    SELECT 1
                    FROM teacher_subjects
                    WHERE teacher_id = $1
                ) AS has_assignments,

                EXISTS (
                    SELECT 1
                    FROM attendance
                    WHERE teacher_id = $1
                ) AS has_attendance,

                EXISTS (
                    SELECT 1
                    FROM classes
                    WHERE teacher_id = $1
                ) AS has_classes`,
            [id]
        );

        const linked = linkedRecords.rows[0];

        const linkedItems = [];

        if (linked.has_assignments) {
            linkedItems.push(
                "Teacher-Subject Assignments"
            );
        }

        if (linked.has_attendance) {
            linkedItems.push(
                "Attendance Records"
            );
        }

        if (linked.has_classes) {
            linkedItems.push(
                "Class Teacher Records"
            );
        }

        // Prevent Deletion of Linked Teacher
        if (linkedItems.length > 0) {

            return res.status(409).json({
                message:
                    "Cannot delete teacher. This teacher is linked to: " +
                    linkedItems.join(", ") +
                    "."
            });
        }

        // Delete Teacher
        const result = await pool.query(
            `DELETE FROM teachers
             WHERE id = $1
             RETURNING id, full_name`,
            [id]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "Teacher not found."
            });
        }

        res.status(200).json({
            message: "Teacher deleted successfully",
            teacher: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Delete teacher error:",
            error.message
        );

        if (error.code === "23503") {

            return res.status(409).json({
                message: "Teacher cannot be deleted because related records exist."
            });
        }

        res.status(500).json({
            message: "Unable to delete teacher"
        });
    }
};


// Export Controllers
module.exports = {
    getAllTeachers,
    createTeacher,
    updateTeacher,
    deleteTeacher
};
