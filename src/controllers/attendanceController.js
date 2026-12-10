
const pool = require("../config/db");

// Get all attendance records
const getAllAttendance = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                a.id,
                a.student_id,
                s.full_name AS student_name,
                s.roll_number,
                a.class_id,
                c.class_name,
                c.section,
                a.teacher_id,
                t.full_name AS teacher_name,
                a.subject_id,
                sub.subject_name,
                sub.subject_code,
                a.attendance_date,
                a.status,
                a.remarks,
                a.created_at

            FROM attendance a

            JOIN students s
                ON a.student_id = s.id

            JOIN classes c
                ON a.class_id = c.id

            JOIN teachers t
                ON a.teacher_id = t.id

            LEFT JOIN subjects sub
                ON a.subject_id = sub.id

            ORDER BY a.id DESC
        `);



        res.status(200).json({
            message: "Attendance records fetched successfully",
            totalRecords: result.rows.length,
            attendance: result.rows
        });

    } catch (error) {
        console.error("Get attendance error:", error.message);

        res.status(500).json({
            message: "Failed to fetch attendance records"
        });
    }
};


// Create attendance record
const createAttendance = async (req, res) => {

    try {

        const {
            student_id,
            class_id,
            teacher_id,
            subject_id,
            attendance_date,
            status,
            remarks
        } = req.body;


        // Validate required fields

        if (
            !student_id ||
            !class_id ||
            !teacher_id ||
            !subject_id ||
            !attendance_date ||
            !status
        ) {
            return res.status(400).json({
                message: "All required attendance fields must be provided"
            });
        }


        // Validate IDs

        const validId = (value, max) => {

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
                BigInt(value) <= max;
        };

        if (
            !validId(student_id, 9223372036854775807n) ||
            !validId(class_id, 9223372036854775807n) ||
            !validId(teacher_id, 9223372036854775807n) ||
            !validId(subject_id, 2147483647n)
        ) {
            return res.status(400).json({
                message: "Invalid Student, Class, Teacher or Subject ID"
            });
        }


        // Validate attendance date

        const datePattern = /^\d{4}-\d{2}-\d{2}$/;

        if (
            typeof attendance_date !== "string" ||
            !datePattern.test(attendance_date)
        ) {
            return res.status(400).json({
                message: "Invalid attendance date format. Use YYYY-MM-DD"
            });
        }

        const parsedDate = new Date(
            `${attendance_date}T00:00:00Z`
        );

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== attendance_date ||
            attendance_date.startsWith("0000-")
        ) {
            return res.status(400).json({
                message: "Invalid attendance date"
            });
        }


        // Current date in India

        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());

        if (attendance_date > today) {
            return res.status(400).json({
                message: "Future attendance dates are not allowed"
            });
        }


        // Validate attendance status

        const allowedStatuses = [
            "Present",
            "Absent",
            "Late"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Status must be Present, Absent or Late"
            });
        }


        // Validate remarks

        if (
            remarks != null &&
            typeof remarks !== "string"
        ) {
            return res.status(400).json({
                message: "Remarks must be text"
            });
        }


        // Verify student belongs to selected class

        const studentResult = await pool.query(
            `SELECT id
             FROM students
             WHERE id = $1
             AND class_id = $2`,
            [student_id, class_id]
        );

        if (studentResult.rows.length === 0) {
            return res.status(400).json({
                message: "Student does not belong to the selected class"
            });
        }


        // Verify Teacher-Class-Subject assignment

        const assignmentResult = await pool.query(
            `SELECT id
             FROM teacher_subjects
             WHERE teacher_id = $1
             AND class_id = $2
             AND subject_id = $3`,
            [teacher_id, class_id, subject_id]
        );

        if (assignmentResult.rows.length === 0) {
            return res.status(400).json({
                message: "Teacher is not assigned to this class and subject"
            });
        }


        // Check duplicate subject-wise attendance

        const existingAttendance = await pool.query(
            `SELECT id
             FROM attendance
             WHERE student_id = $1
             AND class_id = $2
             AND teacher_id = $3
             AND subject_id = $4
             AND attendance_date = $5
             LIMIT 1`,
            [
                student_id,
                class_id,
                teacher_id,
                subject_id,
                attendance_date
            ]
        );

        if (existingAttendance.rows.length > 0) {
            return res.status(409).json({
                message: "Attendance already marked for this student, teacher, class and subject on this date"
            });
        }


        // Insert subject-wise attendance

        const result = await pool.query(
            `INSERT INTO attendance (
                student_id,
                class_id,
                teacher_id,
                subject_id,
                attendance_date,
                status,
                remarks
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *`,
            [
                student_id,
                class_id,
                teacher_id,
                subject_id,
                attendance_date,
                status,
                remarks || null
            ]
        );

        res.status(201).json({
            message: "Attendance marked successfully",
            attendance: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create attendance error:",
            error.message
        );


        // Duplicate attendance protection

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Attendance already marked for this student, teacher, class and subject on this date"
            });
        }


        // Invalid foreign key protection

        if (error.code === "23503") {
            return res.status(400).json({
                message: "Invalid Student, Class, Teacher or Subject"
            });
        }

        res.status(500).json({
            message: "Failed to mark attendance"
        });
    }
};


const updateAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;

        const allowedStatuses = ["Present", "Absent", "Late"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Status must be Present, Absent or Late"
            });
        }

        const result = await pool.query(
            `UPDATE attendance
             SET status = $1, remarks = $2
             WHERE id = $3
             RETURNING *`,
            [status, remarks ?? null, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Attendance record not found"
            });
        }

        res.status(200).json({
            message: "Attendance updated successfully",
            attendance: result.rows[0]
        });

    } catch (error) {
        console.error("Update attendance error:", error.message);

        res.status(500).json({
            message: "Failed to update attendance"
        });
    }
};


const deleteAttendance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || BigInt(id) <= 0n) {
            return res.status(400).json({
                message: "Invalid attendance ID"
            });
        }

        const result = await pool.query(
            "DELETE FROM attendance WHERE id = $1 RETURNING id",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Attendance record not found"
            });
        }

        res.status(200).json({
            message: "Attendance deleted successfully",
            deletedAttendanceId: result.rows[0].id
        });

    } catch (error) {
        console.error("Delete attendance error:", error.message);

        res.status(500).json({
            message: "Failed to delete attendance"
        });
    }
};

module.exports = {
    getAllAttendance,
    createAttendance,
    updateAttendance,
    deleteAttendance
};
