// Class-Subject Mapping Controller

const pool = require("../config/db");


// Validate BIGINT ID
const isValidBigIntId = (id) => {

    if (
        typeof id !== "string" &&
        typeof id !== "number"
    ) {
        return false;
    }

    if (
        typeof id === "number" &&
        !Number.isSafeInteger(id)
    ) {
        return false;
    }

    const value = String(id);

    if (!/^[1-9][0-9]*$/.test(value)) {
        return false;
    }

    if (value.length > 19) {
        return false;
    }

    return BigInt(value) <= 9223372036854775807n;
};


// Validate Subject ID
const isValidSubjectId = (id) => {

    if (!isValidBigIntId(id)) {
        return false;
    }

    return BigInt(id) <= 2147483647n;
};


// Get All Class-Subject Mappings
const getAllClassSubjects = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                cs.id,
                cs.class_id,
                cs.subject_id,

                c.class_name,
                c.section,
                c.academic_year,

                d.id AS department_id,
                d.department_name,
                d.department_code,

                s.subject_name,
                s.subject_code,

                cs.created_at,

                (
                    SELECT COUNT(*)::integer
                    FROM teacher_subjects ts
                    WHERE ts.class_id = cs.class_id
                    AND ts.subject_id = cs.subject_id
                ) AS assigned_teachers

            FROM class_subjects cs

            JOIN classes c
                ON cs.class_id = c.id

            JOIN departments d
                ON c.department_id = d.id

            JOIN subjects s
                ON cs.subject_id = s.id

            ORDER BY
                d.department_code,
                c.id,
                UPPER(TRIM(s.subject_code))
        `);

        return res.status(200).json({
            message:
                "Class-subject mappings fetched successfully",

            totalMappings: result.rows.length,

            classSubjects: result.rows
        });

    } catch (error) {

        console.error(
            "Get Class Subjects Error:",
            error
        );

        return res.status(500).json({
            message:
                "Unable to fetch class-subject mappings"
        });
    }
};


// Create New Class-Subject Mapping
const createClassSubject = async (req, res) => {

    try {

        const {
            class_id,
            subject_id
        } = req.body || {};


        // Validate Class ID
        if (!isValidBigIntId(class_id)) {

            return res.status(400).json({
                message: "Invalid class ID."
            });
        }


        // Validate Subject ID
        if (!isValidSubjectId(subject_id)) {

            return res.status(400).json({
                message: "Invalid subject ID."
            });
        }


        // Check Class Exists
        const classExists = await pool.query(`
            SELECT id
            FROM classes
            WHERE id = $1
        `, [class_id]);

        if (classExists.rows.length === 0) {

            return res.status(404).json({
                message: "Selected class not found."
            });
        }


        // Check Subject Exists
        const subjectExists = await pool.query(`
            SELECT id
            FROM subjects
            WHERE id = $1
        `, [subject_id]);

        if (subjectExists.rows.length === 0) {

            return res.status(404).json({
                message: "Selected subject not found."
            });
        }


        // Check Duplicate Mapping
        const duplicateMapping = await pool.query(`
            SELECT id
            FROM class_subjects

            WHERE class_id = $1
            AND subject_id = $2

            LIMIT 1
        `, [class_id, subject_id]);

        if (duplicateMapping.rows.length > 0) {

            return res.status(409).json({
                message:
                    "This subject is already mapped to the selected class."
            });
        }


        // Create Mapping
        const result = await pool.query(`
            INSERT INTO class_subjects (
                class_id,
                subject_id
            )

            VALUES ($1, $2)

            RETURNING
                id,
                class_id,
                subject_id,
                created_at
        `, [class_id, subject_id]);

        return res.status(201).json({

            message:
                "Subject assigned to class successfully",

            classSubject: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create Class Subject Error:",
            error
        );


        // Duplicate Mapping Protection
        if (error.code === "23505") {

            return res.status(409).json({
                message:
                    "This subject is already mapped to the selected class."
            });
        }


        // Foreign Key Protection
        if (error.code === "23503") {

            return res.status(400).json({
                message:
                    "Selected class or subject is invalid."
            });
        }

        return res.status(500).json({
            message:
                "Unable to assign subject to class"
        });
    }
};


// Delete Class-Subject Mapping
const deleteClassSubject = async (req, res) => {

    try {

        const { id } = req.params;


        // Validate Mapping ID
        if (!isValidBigIntId(id)) {

            return res.status(400).json({
                message: "Invalid mapping ID."
            });
        }


        // Check Mapping Exists
        const mappingExists = await pool.query(`
            SELECT
                id,
                class_id,
                subject_id

            FROM class_subjects

            WHERE id = $1
        `, [id]);

        if (mappingExists.rows.length === 0) {

            return res.status(404).json({
                message:
                    "Class-subject mapping not found."
            });
        }

        const mapping = mappingExists.rows[0];


        // Check Linked Records
        const linkedRecords = await pool.query(`
            SELECT

                EXISTS (
                    SELECT 1
                    FROM teacher_subjects

                    WHERE class_id = $1
                    AND subject_id = $2

                ) AS has_teacher_assignments,

                EXISTS (
                    SELECT 1
                    FROM attendance

                    WHERE class_id = $1
                    AND subject_id = $2

                ) AS has_attendance

        `, [
            mapping.class_id,
            mapping.subject_id
        ]);

        const links = linkedRecords.rows[0];

        const linkedItems = [];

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


        // Prevent Deletion of Linked Mapping
        if (linkedItems.length > 0) {

            return res.status(409).json({
                message:
                    "Cannot remove subject from class. " +
                    "This mapping is linked to: " +
                    linkedItems.join(", ") +
                    "."
            });
        }


        // Delete Unused Mapping
        const result = await pool.query(`
            DELETE FROM class_subjects

            WHERE id = $1

            RETURNING
                id,
                class_id,
                subject_id
        `, [id]);

        if (result.rows.length === 0) {

            return res.status(404).json({
                message:
                    "Class-subject mapping not found."
            });
        }

        return res.status(200).json({
            message:
                "Subject removed from class successfully"
        });

    } catch (error) {

        console.error(
            "Delete Class Subject Error:",
            error
        );


        // Database Foreign Key Protection
        if (error.code === "23503") {

            return res.status(409).json({
                message:
                    "Cannot remove this mapping because existing records are linked to it."
            });
        }

        return res.status(500).json({
            message:
                "Unable to remove subject from class"
        });
    }
};


// Export Controller Functions
module.exports = {
    getAllClassSubjects,
    createClassSubject,
    deleteClassSubject
};