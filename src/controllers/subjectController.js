// Subject Management Controller

const pool = require("../config/db");


// Validate Subject ID
const isValidSubjectId = (id) => {
    if (
        typeof id !== "string" &&
        typeof id !== "number"
    ) {
        return false;
    }

    if (!/^[1-9][0-9]*$/.test(String(id))) {
        return false;
    }

    const numericId = Number(id);

    return (
        Number.isSafeInteger(numericId) &&
        numericId > 0 &&
        numericId <= 2147483647
    );
};


// Validate Subject Details
const validateSubjectDetails = (
    subject_name,
    subject_code
) => {

    if (
        typeof subject_name !== "string" ||
        typeof subject_code !== "string" ||
        !subject_name.trim() ||
        !subject_code.trim()
    ) {
        return {
            error: "Subject name and code are required."
        };
    }

    const name = subject_name.trim();

    const code = subject_code
        .trim()
        .toUpperCase();

    if (name.length > 100) {
        return {
            error: "Subject name cannot exceed 100 characters."
        };
    }

    if (code.length > 30) {
        return {
            error: "Subject code cannot exceed 30 characters."
        };
    }

    return {
        name,
        code
    };
};


// Handle Subject Database Errors
const handleSubjectError = (
    error,
    res,
    defaultMessage
) => {

    if (error.code === "23505") {
        return res.status(409).json({
            message: "Subject code already exists."
        });
    }

    if (error.code === "23514") {
        return res.status(400).json({
            message: "Subject name and code must be valid."
        });
    }

    if (error.code === "22001") {
        return res.status(400).json({
            message: "Subject name or code is too long."
        });
    }

    return res.status(500).json({
        message: defaultMessage
    });
};


// Get All Subjects
const getAllSubjects = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                s.id,
                s.subject_name,
                s.subject_code,

                COALESCE(
                    (
                        SELECT jsonb_agg(
                            jsonb_build_object(
                                'mapping_id', cs.id::text,
                                'class_id', c.id::text,
                                'class_name', c.class_name,
                                'section', c.section,
                                'academic_year', c.academic_year,
                                'department_id', d.id::text,
                                'department_name', d.department_name,
                                'department_code', d.department_code
                            )
                            ORDER BY d.department_code, c.id
                        )
                        FROM class_subjects cs

                        JOIN classes c
                            ON cs.class_id = c.id

                        JOIN departments d
                            ON c.department_id = d.id

                        WHERE cs.subject_id = s.id
                    ),
                    '[]'::jsonb
                ) AS class_mappings

            FROM subjects s

            ORDER BY
                UPPER(TRIM(s.subject_code)),
                s.id
        `);

        return res.status(200).json({
            message: "Subjects fetched successfully",
            totalSubjects: result.rows.length,
            subjects: result.rows
        });

    } catch (error) {

        console.error(
            "Get Subjects Error:",
            error
        );

        return res.status(500).json({
            message: "Unable to fetch subjects"
        });
    }
};


// Add New Subject
const createSubject = async (req, res) => {

    try {

        const {
            subject_name,
            subject_code
        } = req.body || {};

        const validation = validateSubjectDetails(
            subject_name,
            subject_code
        );

        if (validation.error) {
            return res.status(400).json({
                message: validation.error
            });
        }

        const { name, code } = validation;


        // Check Duplicate Subject Code
        const duplicateSubject = await pool.query(`
            SELECT id
            FROM subjects
            WHERE UPPER(TRIM(subject_code)) = $1
            LIMIT 1
        `, [code]);

        if (duplicateSubject.rows.length > 0) {
            return res.status(409).json({
                message: "Subject code already exists."
            });
        }


        // Insert New Subject
        const result = await pool.query(`
            INSERT INTO subjects (
                subject_name,
                subject_code
            )
            VALUES ($1, $2)

            RETURNING
                id,
                subject_name,
                subject_code
        `, [name, code]);

        return res.status(201).json({
            message: "Subject created successfully",
            subject: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create Subject Error:",
            error
        );

        return handleSubjectError(
            error,
            res,
            "Unable to create subject"
        );
    }
};


// Update Existing Subject
const updateSubject = async (req, res) => {

    try {

        const { id } = req.params;

        if (!isValidSubjectId(id)) {
            return res.status(400).json({
                message: "Invalid subject ID."
            });
        }

        const {
            subject_name,
            subject_code
        } = req.body || {};

        const validation = validateSubjectDetails(
            subject_name,
            subject_code
        );

        if (validation.error) {
            return res.status(400).json({
                message: validation.error
            });
        }

        const { name, code } = validation;


        // Check Subject Exists
        const subjectExists = await pool.query(`
            SELECT id
            FROM subjects
            WHERE id = $1
        `, [id]);

        if (subjectExists.rows.length === 0) {
            return res.status(404).json({
                message: "Subject not found."
            });
        }


        // Check Duplicate Subject Code
        const duplicateSubject = await pool.query(`
            SELECT id
            FROM subjects
            WHERE UPPER(TRIM(subject_code)) = $1
            AND id <> $2
            LIMIT 1
        `, [code, id]);

        if (duplicateSubject.rows.length > 0) {
            return res.status(409).json({
                message: "Subject code already exists."
            });
        }


        // Update Subject
        const result = await pool.query(`
            UPDATE subjects

            SET
                subject_name = $1,
                subject_code = $2

            WHERE id = $3

            RETURNING
                id,
                subject_name,
                subject_code
        `, [name, code, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Subject not found."
            });
        }

        return res.status(200).json({
            message: "Subject updated successfully",
            subject: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Update Subject Error:",
            error
        );

        return handleSubjectError(
            error,
            res,
            "Unable to update subject"
        );
    }
};


// Delete Existing Subject
const deleteSubject = async (req, res) => {

    try {

        const { id } = req.params;

        if (!isValidSubjectId(id)) {
            return res.status(400).json({
                message: "Invalid subject ID."
            });
        }


        // Check Subject Exists
        const subjectExists = await pool.query(`
            SELECT
                id,
                subject_name,
                subject_code
            FROM subjects
            WHERE id = $1
        `, [id]);

        if (subjectExists.rows.length === 0) {
            return res.status(404).json({
                message: "Subject not found."
            });
        }


        // Check Linked Records
        const linkedRecords = await pool.query(`
            SELECT

                EXISTS (
                    SELECT 1
                    FROM class_subjects
                    WHERE subject_id = $1
                ) AS has_class_mappings,

                EXISTS (
                    SELECT 1
                    FROM teacher_subjects
                    WHERE subject_id = $1
                ) AS has_teacher_assignments,

                EXISTS (
                    SELECT 1
                    FROM attendance
                    WHERE subject_id = $1
                ) AS has_attendance

        `, [id]);

        const links = linkedRecords.rows[0];

        const linkedItems = [];

        if (links.has_class_mappings) {
            linkedItems.push(
                "Class-Subject Mappings"
            );
        }

        if (links.has_teacher_assignments) {
            linkedItems.push(
                "Teacher-Subject Assignments"
            );
        }

        if (links.has_attendance) {
            linkedItems.push(
                "Attendance Records"
            );
        }


        // Prevent Deletion of Linked Subject
        if (linkedItems.length > 0) {

            return res.status(409).json({
                message:
                    "Cannot delete subject. " +
                    "This subject is linked to: " +
                    linkedItems.join(", ") +
                    "."
            });
        }


        // Delete Unused Subject
        const result = await pool.query(`
            DELETE FROM subjects

            WHERE id = $1

            RETURNING
                id,
                subject_name,
                subject_code
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Subject not found."
            });
        }

        return res.status(200).json({
            message: "Subject deleted successfully"
        });

    } catch (error) {

        console.error(
            "Delete Subject Error:",
            error
        );

        if (error.code === "23503") {

            return res.status(409).json({
                message:
                    "Cannot delete subject because " +
                    "existing records are linked to it."
            });
        }

        return res.status(500).json({
            message: "Unable to delete subject"
        });
    }
};


// Export Controller Functions
module.exports = {
    getAllSubjects,
    createSubject,
    updateSubject,
    deleteSubject
};