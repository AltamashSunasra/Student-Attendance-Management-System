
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


// Normalize roll number
const normalizeRollNumber = (value) => {
    if (typeof value !== "string") {
        return null;
    }

    const roll = value.trim();

    if (
        !/^\d+$/.test(roll) ||
        roll.length > 50
    ) {
        return null;
    }

    const normalized = roll.replace(/^0+/, "");

    return normalized || null;
};


// Get all students
const getAllStudents = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                s.id,
                s.full_name,
                s.email,
                s.roll_number,
                s.class_id,
                c.class_name,
                c.section,
                c.academic_year,
                c.department_id,
                d.department_name,
                d.department_code
            FROM students s
            INNER JOIN classes c
                ON s.class_id = c.id
            INNER JOIN departments d
                ON c.department_id = d.id
            ORDER BY
                d.id ASC,
                c.id ASC,
                LENGTH(s.roll_number) ASC,
                s.roll_number ASC,
                s.id ASC
        `);

        res.status(200).json({
            message: "Students fetched successfully",
            totalStudents: result.rows.length,
            students: result.rows
        });

    } catch (error) {
        console.error(
            "Get students error:",
            error.message
        );

        res.status(500).json({
            message: "Unable to fetch students"
        });
    }
};


// Create a new student
const createStudent = async (req, res) => {
    try {
        const {
            full_name,
            email,
            roll_number,
            class_id,
            password
        } = req.body || {};

        // Validate required details
        if (
            typeof full_name !== "string" ||
            full_name.trim().length < 2 ||
            full_name.trim().length > 100 ||
            typeof email !== "string" ||
            !email.trim() ||
            !isValidId(class_id) ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message:
                    "Please enter all required details correctly."
            });
        }

        // Normalize roll number
        const normalizedRoll =
            normalizeRollNumber(roll_number);

        if (!normalizedRoll) {
            return res.status(400).json({
                message:
                    "Roll number must be a positive whole number."
            });
        }

        // Validate password
        if (password.length < 8) {
            return res.status(400).json({
                message:
                    "Password must be at least 8 characters."
            });
        }

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message:
                    "Password cannot exceed 72 bytes."
            });
        }

        // Normalize and validate email
        const normalizedEmail =
            email.trim().toLowerCase();

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message:
                    "Please enter a valid email address."
            });
        }

        // Check whether class exists
        const classResult = await pool.query(
            `SELECT id FROM classes
             WHERE id = $1`,
            [class_id]
        );

        if (classResult.rows.length === 0) {
            return res.status(400).json({
                message:
                    "Selected class does not exist."
            });
        }

        // Check duplicate email
        const existingEmail = await pool.query(
            `SELECT id FROM students
             WHERE email = $1`,
            [normalizedEmail]
        );

        if (existingEmail.rows.length > 0) {
            return res.status(409).json({
                message:
                    "This email is already registered."
            });
        }

        // Check class-wise duplicate roll number
        const existingRoll = await pool.query(
            `SELECT id FROM students
             WHERE class_id = $1
             AND roll_number = $2`,
            [class_id, normalizedRoll]
        );

        if (existingRoll.rows.length > 0) {
            return res.status(409).json({
                message:
                    "This roll number already exists in the selected class."
            });
        }

        // Hash password
        const passwordHash =
            await bcrypt.hash(password, 12);

        // Insert student
        const result = await pool.query(
            `INSERT INTO students
                (
                    full_name,
                    email,
                    roll_number,
                    class_id,
                    password_hash
                )
             VALUES ($1, $2, $3, $4, $5)
             RETURNING
                id,
                full_name,
                email,
                roll_number,
                class_id`,
            [
                full_name.trim(),
                normalizedEmail,
                normalizedRoll,
                class_id,
                passwordHash
            ]
        );

        res.status(201).json({
            message: "Student created successfully",
            student: result.rows[0]
        });

    } catch (error) {
        console.error(
            "Create student error:",
            error.message
        );

        if (error.code === "23505") {

            if (
                error.constraint ===
                "students_email_key"
            ) {
                return res.status(409).json({
                    message:
                        "This email is already registered."
                });
            }

            if (
                error.constraint ===
                "unique_student_class_roll"
            ) {
                return res.status(409).json({
                    message:
                        "This roll number already exists in the selected class."
                });
            }

            return res.status(409).json({
                message:
                    "Duplicate student details."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Invalid class selected."
            });
        }

        if (
            error.code === "23514" &&
            error.constraint ===
                "valid_student_roll_number"
        ) {
            return res.status(400).json({
                message: "Invalid roll number."
            });
        }

        res.status(500).json({
            message: "Unable to create student"
        });
    }
};


// Update an existing student
const updateStudent = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            full_name,
            email,
            roll_number,
            class_id
        } = req.body || {};

        // Validate student ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid student ID."
            });
        }

        // Validate student details
        if (
            typeof full_name !== "string" ||
            full_name.trim().length < 2 ||
            full_name.trim().length > 100 ||
            typeof email !== "string" ||
            !email.trim() ||
            !isValidId(class_id)
        ) {
            return res.status(400).json({
                message:
                    "Enter valid student details."
            });
        }

        // Normalize roll number
        const normalizedRoll =
            normalizeRollNumber(roll_number);

        if (!normalizedRoll) {
            return res.status(400).json({
                message:
                    "Roll number must be a positive whole number."
            });
        }

        // Normalize and validate email
        const normalizedEmail =
            email.trim().toLowerCase();

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message:
                    "Please enter a valid email address."
            });
        }

        // Check whether student exists
        const studentExists = await pool.query(
            `SELECT id, class_id, roll_number
            FROM students
            WHERE id = $1`,
            [id]
        );

        if (studentExists.rows.length === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        // Protect existing attendance records
const currentStudent = studentExists.rows[0];

const classChanged =
    String(currentStudent.class_id) !== String(class_id);

const rollChanged =
    currentStudent.roll_number !== normalizedRoll;

if (classChanged || rollChanged) {

    const attendanceExists = await pool.query(
        `SELECT 1 FROM attendance
         WHERE student_id = $1
         LIMIT 1`,
        [id]
    );

    if (attendanceExists.rows.length > 0) {

        return res.status(409).json({
            message:
                "Cannot change class or roll number because attendance records are linked to this student."
        });

    }
}

        // Check whether class exists
        const classExists = await pool.query(
            `SELECT id FROM classes
             WHERE id = $1`,
            [class_id]
        );

        if (classExists.rows.length === 0) {
            return res.status(400).json({
                message:
                    "Selected class does not exist."
            });
        }

        // Check duplicate email
        const duplicateEmail = await pool.query(
            `SELECT id FROM students
             WHERE email = $1
             AND id <> $2`,
            [normalizedEmail, id]
        );

        if (duplicateEmail.rows.length > 0) {
            return res.status(409).json({
                message:
                    "This email belongs to another student."
            });
        }

        // Check class-wise duplicate roll number
        const duplicateRoll = await pool.query(
            `SELECT id FROM students
             WHERE class_id = $1
             AND roll_number = $2
             AND id <> $3`,
            [class_id, normalizedRoll, id]
        );

        if (duplicateRoll.rows.length > 0) {
            return res.status(409).json({
                message:
                    "This roll number already exists in the selected class."
            });
        }

        // Update student
        const result = await pool.query(
            `UPDATE students
             SET
                full_name = $1,
                email = $2,
                roll_number = $3,
                class_id = $4
             WHERE id = $5
             RETURNING
                id,
                full_name,
                email,
                roll_number,
                class_id`,
            [
                full_name.trim(),
                normalizedEmail,
                normalizedRoll,
                class_id,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        res.status(200).json({
            message: "Student updated successfully",
            student: result.rows[0]
        });

    } catch (error) {
        console.error(
            "Update student error:",
            error.message
        );

        if (error.code === "23505") {

            if (
                error.constraint ===
                "students_email_key"
            ) {
                return res.status(409).json({
                    message:
                        "This email belongs to another student."
                });
            }

            if (
                error.constraint ===
                "unique_student_class_roll"
            ) {
                return res.status(409).json({
                    message:
                        "This roll number already exists in the selected class."
                });
            }

            return res.status(409).json({
                message:
                    "Duplicate student details."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Invalid class selected."
            });
        }

        if (
            error.code === "23514" &&
            error.constraint ===
                "valid_student_roll_number"
        ) {
            return res.status(400).json({
                message: "Invalid roll number."
            });
        }

        res.status(500).json({
            message: "Unable to update student"
        });
    }
};


// Delete an existing student
const deleteStudent = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate student ID
        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid student ID."
            });
        }

        // Delete student
        const result = await pool.query(
            `DELETE FROM students
             WHERE id = $1
             RETURNING id, full_name`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        res.status(200).json({
            message: "Student deleted successfully",
            student: result.rows[0]
        });

    } catch (error) {
        console.error(
            "Delete student error:",
            error.message
        );

        if (error.code === "23503") {
            return res.status(409).json({
                message:
                    "Student cannot be deleted because existing records are linked to this student."
            });
        }

        res.status(500).json({
            message: "Unable to delete student"
        });
    }
};


// Export all functions
module.exports = {
    getAllStudents,
    createStudent,
    updateStudent,
    deleteStudent
};
