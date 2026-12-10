
const pool = require("../config/db");


// =====================================
// Validate ID
// =====================================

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

    return /^\d+$/.test(String(value)) &&
        BigInt(value) > 0n &&
        BigInt(value) <= 9223372036854775807n;

};


// =====================================
// Get All Classes
// =====================================

const getAllClasses = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                c.id,
                c.class_name,
                c.section,
                c.academic_year,
                c.department_id,
                d.department_name,
                d.department_code
            FROM classes c
            LEFT JOIN departments d
                ON c.department_id = d.id
            ORDER BY c.id ASC
        `);

        res.status(200).json({
            message: "Classes fetched successfully",
            totalClasses: result.rows.length,
            classes: result.rows
        });

    } catch (error) {

        console.error(
            "Get classes error:",
            error.message
        );

        res.status(500).json({
            message: "Unable to fetch classes"
        });

    }

};


// =====================================
// Create New Class
// =====================================

const createClass = async (req, res) => {

    try {

        const {
            department_id,
            class_name,
            section,
            academic_year
        } = req.body || {};

        if (!isValidId(department_id)) {

            return res.status(400).json({
                message: "Please select a valid department"
            });

        }

        if (
            typeof class_name !== "string" ||
            !class_name.trim() ||
            typeof academic_year !== "string" ||
            !academic_year.trim()
        ) {

            return res.status(400).json({
                message: "Class name and academic year are required"
            });

        }

        if (
            section != null &&
            typeof section !== "string"
        ) {

            return res.status(400).json({
                message: "Invalid section"
            });

        }

        const name = class_name.trim();

        const classSection =
            typeof section === "string" && section.trim()
                ? section.trim().toUpperCase()
                : null;

        const year = academic_year.trim();


        // Check Department

        const departmentResult = await pool.query(
            `SELECT id
             FROM departments
             WHERE id = $1`,
            [department_id]
        );

        if (departmentResult.rows.length === 0) {

            return res.status(400).json({
                message: "Department not found"
            });

        }


        // Check Duplicate Class

        const existingClass = await pool.query(
            `SELECT id
             FROM classes
             WHERE department_id = $1
             AND LOWER(TRIM(class_name)) = LOWER($2)
             AND UPPER(TRIM(COALESCE(section, '')))
                 = COALESCE($3, '')
             AND TRIM(academic_year) = $4`,
            [
                department_id,
                name,
                classSection,
                year
            ]
        );

        if (existingClass.rows.length > 0) {

            return res.status(409).json({
                message: "This class already exists in the selected department"
            });

        }


        // Insert Class

        const result = await pool.query(
            `INSERT INTO classes
                (
                    department_id,
                    class_name,
                    section,
                    academic_year
                )
             VALUES ($1, $2, $3, $4)
             RETURNING
                id,
                department_id,
                class_name,
                section,
                academic_year`,
            [
                department_id,
                name,
                classSection,
                year
            ]
        );

        res.status(201).json({
            message: "Class created successfully",
            class: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create class error:",
            error.message
        );

        if (error.code === "23505") {

            return res.status(409).json({
                message: "This class already exists"
            });

        }

        if (error.code === "23503") {

            return res.status(400).json({
                message: "Invalid department"
            });

        }

        res.status(500).json({
            message: "Unable to create class"
        });

    }

};


// =====================================
// Update Existing Class
// =====================================

const updateClass = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            department_id,
            class_name,
            section,
            academic_year
        } = req.body || {};

        if (!isValidId(id)) {

            return res.status(400).json({
                message: "Invalid class ID"
            });

        }

        if (!isValidId(department_id)) {

            return res.status(400).json({
                message: "Please select a valid department"
            });

        }

        if (
            typeof class_name !== "string" ||
            !class_name.trim() ||
            typeof academic_year !== "string" ||
            !academic_year.trim()
        ) {

            return res.status(400).json({
                message: "Class name and academic year are required"
            });

        }

        if (
            section != null &&
            typeof section !== "string"
        ) {

            return res.status(400).json({
                message: "Invalid section"
            });

        }

        const name = class_name.trim();

        const classSection =
            typeof section === "string" && section.trim()
                ? section.trim().toUpperCase()
                : null;

        const year = academic_year.trim();


        // Check Existing Class

        const classResult = await pool.query(
            `SELECT id, department_id
             FROM classes
             WHERE id = $1`,
            [id]
        );

        if (classResult.rows.length === 0) {

            return res.status(404).json({
                message: "Class not found"
            });

        }


        // Check Department

        const departmentResult = await pool.query(
            `SELECT id
             FROM departments
             WHERE id = $1`,
            [department_id]
        );

        if (departmentResult.rows.length === 0) {

            return res.status(400).json({
                message: "Department not found"
            });

        }


        // Protect Existing Department Relationship

        const oldDepartmentId =
            classResult.rows[0].department_id;

        if (
            oldDepartmentId !== null &&
            BigInt(oldDepartmentId) !== BigInt(department_id)
        ) {

            const linkedRecords = await pool.query(
                `SELECT
                    EXISTS (
                        SELECT 1 FROM students
                        WHERE class_id = $1
                    ) AS has_students,

                    EXISTS (
                        SELECT 1 FROM teacher_subjects
                        WHERE class_id = $1
                    ) AS has_assignments,

                    EXISTS (
                        SELECT 1 FROM attendance
                        WHERE class_id = $1
                    ) AS has_attendance,

                    EXISTS (
                        SELECT 1 FROM classes
                        WHERE id = $1
                        AND teacher_id IS NOT NULL
                    ) AS has_teacher`,
                [id]
            );

            const linked = linkedRecords.rows[0];

            const linkedItems = [];

            if (linked.has_students) {
                linkedItems.push("Students");
            }

            if (linked.has_assignments) {
                linkedItems.push("Teacher-Subject Assignments");
            }

            if (linked.has_attendance) {
                linkedItems.push("Attendance Records");
            }

            if (linked.has_teacher) {
                linkedItems.push("Class Teacher");
            }

            if (linkedItems.length > 0) {

                return res.status(409).json({
                    message:
                        "Cannot change department. This class is linked to: " +
                        linkedItems.join(", ") + "."
                });

            }

        }


        // Check Duplicate Class

        const existingClass = await pool.query(
            `SELECT id
             FROM classes
             WHERE department_id = $1
             AND LOWER(TRIM(class_name)) = LOWER($2)
             AND UPPER(TRIM(COALESCE(section, '')))
                 = COALESCE($3, '')
             AND TRIM(academic_year) = $4
             AND id <> $5`,
            [
                department_id,
                name,
                classSection,
                year,
                id
            ]
        );

        if (existingClass.rows.length > 0) {

            return res.status(409).json({
                message: "This class already exists in the selected department"
            });

        }


        // Update Class

        const result = await pool.query(
            `UPDATE classes
             SET department_id = $1,
                 class_name = $2,
                 section = $3,
                 academic_year = $4
             WHERE id = $5
             RETURNING
                id,
                department_id,
                class_name,
                section,
                academic_year`,
            [
                department_id,
                name,
                classSection,
                year,
                id
            ]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "Class not found"
            });

        }

        res.status(200).json({
            message: "Class updated successfully",
            class: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Update class error:",
            error.message
        );

        if (error.code === "23505") {

            return res.status(409).json({
                message: "This class already exists"
            });

        }

        if (error.code === "23503") {

            return res.status(400).json({
                message: "Invalid department"
            });

        }

        res.status(500).json({
            message: "Unable to update class"
        });

    }

};


// =====================================
// Delete Existing Class
// =====================================

const deleteClass = async (req, res) => {

    try {

        const { id } = req.params;

        if (!isValidId(id)) {

            return res.status(400).json({
                message: "Invalid class ID"
            });

        }

        const result = await pool.query(
            `DELETE FROM classes
             WHERE id = $1
             RETURNING id`,
            [id]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                message: "Class not found"
            });

        }

        res.status(200).json({
            message: "Class deleted successfully",
            deletedClassId: result.rows[0].id
        });

    } catch (error) {

        console.error(
            "Delete class error:",
            error.message
        );

        if (error.code === "23503") {

            return res.status(409).json({
                message: "Cannot delete this class because it is linked to existing records"
            });

        }

        res.status(500).json({
            message: "Unable to delete class"
        });

    }

};


// =====================================
// Export Controllers
// =====================================

module.exports = {
    getAllClasses,
    createClass,
    updateClass,
    deleteClass
};
