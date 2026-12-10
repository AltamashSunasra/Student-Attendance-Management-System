
const pool = require("../config/db");


// Get All Assignments

const getAllAssignments = async (req, res) => {

    try {

        
        const result = await pool.query(`
            SELECT
                ts.id,
                ts.teacher_id,
                t.full_name AS teacher_name,
                ts.class_id,
                c.class_name,
                c.section,
                ts.subject_id,
                s.subject_name,
                s.subject_code,
                ts.created_at
            FROM teacher_subjects ts
            JOIN teachers t
                ON ts.teacher_id = t.id
            JOIN classes c
                ON ts.class_id = c.id
            JOIN subjects s
                ON ts.subject_id = s.id
            ORDER BY ts.id ASC
        `);


        res.status(200).json({
            message: "Assignments fetched successfully",
            totalAssignments: result.rows.length,
            assignments: result.rows
        });

    } catch (error) {

        console.error("Fetch Assignments Error:", error);

        res.status(500).json({
            message: "Failed to fetch assignments"
        });

    }
};


// Create New Assignment

const createAssignment = async (req, res) => {

    const {
        teacher_id,
        class_id,
        subject_id
    } = req.body;

    // Validate IDs

    if (
        !Number.isInteger(teacher_id) ||
        !Number.isInteger(class_id) ||
        !Number.isInteger(subject_id) ||
        teacher_id <= 0 ||
        class_id <= 0 ||
        subject_id <= 0
    ) {
        return res.status(400).json({
            message: "Valid Teacher, Class and Subject are required"
        });
    }

    try {

        const result = await pool.query(`
            INSERT INTO teacher_subjects
                (teacher_id, class_id, subject_id)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [
            teacher_id,
            class_id,
            subject_id
        ]);

        res.status(201).json({
            message: "Assignment created successfully",
            assignment: result.rows[0]
        });

    } catch (error) {

        // Duplicate Assignment

        if (error.code === "23505") {
            return res.status(409).json({
                message: "This teacher is already assigned to this class and subject"
            });
        }

        
        // Historical Attendance Protection

        if (
            error.code === "23503" &&
            error.constraint === "fk_attendance_teacher_assignment"
        ) {
            return res.status(409).json({
                message: "Cannot modify this assignment because attendance records are linked to it."
            });
        }

        // Invalid Foreign Key

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Invalid Teacher, Class or Subject"
            });
        }


        console.error("Create Assignment Error:", error);

        res.status(500).json({
            message: "Failed to create assignment"
        });
    }
};


// Update Assignment

const updateAssignment = async (req, res) => {

    const id = Number(req.params.id);

    const {
        teacher_id,
        class_id,
        subject_id
    } = req.body;

    // Validate Assignment ID

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid Assignment ID"
        });
    }

    // Validate Teacher, Class and Subject IDs

    if (
        !Number.isInteger(teacher_id) ||
        !Number.isInteger(class_id) ||
        !Number.isInteger(subject_id) ||
        teacher_id <= 0 ||
        class_id <= 0 ||
        subject_id <= 0
    ) {
        return res.status(400).json({
            message: "Valid Teacher, Class and Subject are required"
        });
    }

    try {

        const result = await pool.query(`
            UPDATE teacher_subjects
            SET
                teacher_id = $1,
                class_id = $2,
                subject_id = $3
            WHERE id = $4
            RETURNING *
        `, [
            teacher_id,
            class_id,
            subject_id,
            id
        ]);

        // Assignment Not Found

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Assignment not found"
            });
        }

        res.status(200).json({
            message: "Assignment updated successfully",
            assignment: result.rows[0]
        });

    } catch (error) {

        // Duplicate Assignment

        if (error.code === "23505") {
            return res.status(409).json({
                message: "This teacher is already assigned to this class and subject"
            });
        }

        // Invalid Foreign Key

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Invalid Teacher, Class or Subject"
            });
        }

        console.error("Update Assignment Error:", error);

        res.status(500).json({
            message: "Failed to update assignment"
        });
    }
};


// Delete Assignment

const deleteAssignment = async (req, res) => {

    const id = Number(req.params.id);

    // Validate Assignment ID

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid Assignment ID"
        });
    }

    try {

        const result = await pool.query(`
            DELETE FROM teacher_subjects
            WHERE id = $1
            RETURNING id
        `, [id]);

        // Assignment Not Found

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Assignment not found"
            });
        }

        res.status(200).json({
            message: "Assignment deleted successfully"
        });

    } catch (error) {

        
        // Historical Attendance Protection

        if (
            error.code === "23503" &&
            error.constraint === "fk_attendance_teacher_assignment"
        ) {
            return res.status(409).json({
                message: "Cannot delete this assignment because attendance records are linked to it."
            });
        }

        // Other Foreign Key Protection

        if (error.code === "23503") {
            return res.status(409).json({
                message: "Cannot delete assignment because it is linked to other records"
            });
        }


        console.error("Delete Assignment Error:", error);

        res.status(500).json({
            message: "Failed to delete assignment"
        });
    }
};

module.exports = {
    getAllAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment
};
