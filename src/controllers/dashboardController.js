const pool = require("../config/db");

const getDashboardStats = async (req, res) => {
    try {
        const [
            adminResult,
            teacherResult,
            studentResult,
            classResult,
            attendanceResult
        ] = await Promise.all([
            pool.query("SELECT COUNT(*)::int AS total FROM admins"),
            pool.query("SELECT COUNT(*)::int AS total FROM teachers"),
            pool.query("SELECT COUNT(*)::int AS total FROM students"),
            pool.query("SELECT COUNT(*)::int AS total FROM classes"),
            pool.query("SELECT COUNT(*)::int AS total FROM attendance")
        ]);

        res.status(200).json({
            message: "Dashboard statistics fetched successfully",
            statistics: {
                totalAdmins: adminResult.rows[0].total,
                totalTeachers: teacherResult.rows[0].total,
                totalStudents: studentResult.rows[0].total,
                totalClasses: classResult.rows[0].total,
                totalAttendanceRecords: attendanceResult.rows[0].total
            }
        });

    } catch (error) {
        console.error("Dashboard error:", error.message);

        res.status(500).json({
            message: "Unable to fetch dashboard statistics"
        });
    }
};

module.exports = {
    getDashboardStats
};