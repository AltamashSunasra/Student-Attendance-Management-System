
const attendanceMessage = document.getElementById("attendanceMessage");
const attendanceTableBody = document.getElementById("attendanceTableBody");
const addAttendanceForm = document.getElementById("addAttendanceForm");
const addAttendanceMessage = document.getElementById("addAttendanceMessage");

const attendanceSearch = document.getElementById("attendanceSearch");
const attendanceFilter = document.getElementById("attendanceFilter");
const attendanceClassFilter = document.getElementById("attendanceClassFilter");
const attendanceSubjectFilter = document.getElementById("attendanceSubjectFilter");
const attendanceTeacherFilter = document.getElementById("attendanceTeacherFilter");
const attendanceDateFilter = document.getElementById("attendanceDateFilter");
const clearDateFilter = document.getElementById("clearDateFilter");
const totalAttendanceCount = document.getElementById("totalAttendanceCount");
const presentAttendanceCount = document.getElementById("presentAttendanceCount");
const absentAttendanceCount = document.getElementById("absentAttendanceCount");
const lateAttendanceCount = document.getElementById("lateAttendanceCount");

const prevPageButton = document.getElementById("prevPage");
const nextPageButton = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");

const studentSelect = document.getElementById("studentId");
const classSelect = document.getElementById("classId");
const teacherSelect = document.getElementById("teacherId");
const subjectSelect = document.getElementById("subjectId");

let allStudents = [];
let allClasses = [];
let allAssignments = [];

let allAttendance = [];
let currentPage = 1;
const recordsPerPage = 10;

// Get admin token
function getToken() {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
        window.location.href = "/login.html";
        return null;
    }

    return token;
}

// Common API request
async function apiRequest(url, options = {}) {
    const token = getToken();

    if (!token) {
        throw new Error("Login required");
    }

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            Authorization: `Bearer ${token}`
        }
    });

    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        window.location.href = "/login.html";
        throw new Error("Session expired");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

// Load attendance records
async function loadAttendance() {
    try {
        const data = await apiRequest("/api/attendance");

        allAttendance = data.attendance || [];
        currentPage = 1;

        displayAttendance();
    } catch (error) {
        attendanceMessage.textContent = error.message;
    }
}


// Load dropdown data
async function loadDropdowns() {

    classSelect.disabled = true;
    teacherSelect.disabled = true;
    subjectSelect.disabled = true;
    studentSelect.disabled = true;

    try {

        const [studentsData, classesData, assignmentsData] =
            await Promise.all([
                apiRequest("/api/students"),
                apiRequest("/api/classes"),
                apiRequest("/api/assignments")
            ]);

        allStudents = studentsData.students || [];
        allClasses = classesData.classes || [];

        populateSelect(
            attendanceClassFilter,
            allClasses.map(record => ({
                id: record.id,
                name: record.section
                    ? `${record.class_name} - ${record.section}`
                    : record.class_name
            })),
            "name",
            "Select Class"
        );

        allAssignments = assignmentsData.assignments || [];

        populateSelect(
            classSelect,
            allClasses.map(record => ({
                id: record.id,
                name: record.section
                    ? `${record.class_name} - ${record.section}`
                    : record.class_name
            })),
            "name",
            "Select Class"
        );

        classSelect.disabled = allClasses.length === 0;

        updateClassDropdowns();

    } catch (error) {

        addAttendanceMessage.textContent =
            "Failed to load dropdowns: " + error.message;
    }
}


// Fill dropdown
function populateSelect(select, records, nameField, placeholder) {

    select.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = placeholder;

    select.appendChild(defaultOption);

    records.forEach(record => {

        const option = document.createElement("option");

        option.value = record.id;
        option.textContent =
            record[nameField] || record.name || "Unknown";

        select.appendChild(option);
    });
}


// Update teachers and students according to selected class
function updateClassDropdowns() {

    const selectedClassId = classSelect.value;

    const classAssignments = allAssignments.filter(record =>
        String(record.class_id) === selectedClassId
    );

    // Remove duplicate teachers
    const uniqueTeachers = new Map();

    classAssignments.forEach(record => {

        uniqueTeachers.set(String(record.teacher_id), {
            id: record.teacher_id,
            name: record.teacher_name
        });
    });

    const teachers = [...uniqueTeachers.values()];

    populateSelect(
        teacherSelect,
        teachers,
        "name",
        "Select Teacher"
    );

    teacherSelect.disabled =
        !selectedClassId || teachers.length === 0;


    // Filter students by selected class

    const students = allStudents.filter(record =>
        String(record.class_id) === selectedClassId
    );

    populateSelect(
        studentSelect,
        students,
        "full_name",
        "Select Student"
    );

    studentSelect.disabled =
        !selectedClassId || students.length === 0;


    // Reset subject dropdown

    updateSubjectDropdown();
}


// Update subjects according to selected class and teacher
function updateSubjectDropdown() {

    const selectedClassId = classSelect.value;
    const selectedTeacherId = teacherSelect.value;

    const matchingAssignments = allAssignments.filter(record =>

        String(record.class_id) === selectedClassId &&

        String(record.teacher_id) === selectedTeacherId
    );


    // Remove duplicate subjects

    const uniqueSubjects = new Map();

    matchingAssignments.forEach(record => {

        uniqueSubjects.set(String(record.subject_id), {

            id: record.subject_id,

            name: record.subject_code
                ? `${record.subject_name} (${record.subject_code})`
                : record.subject_name
        });
    });

    const subjects = [...uniqueSubjects.values()];

    populateSelect(
        subjectSelect,
        subjects,
        "name",
        "Select Subject"
    );

    subjectSelect.disabled =
        !selectedClassId ||
        !selectedTeacherId ||
        subjects.length === 0;
}


// Class selection event
classSelect.addEventListener("change", () => {

    updateClassDropdowns();
});


// Teacher selection event
teacherSelect.addEventListener("change", () => {

    updateSubjectDropdown();
});


// Fill dropdown
function populateSelect(select, records, nameField, placeholder) {

    select.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = placeholder;

    select.appendChild(defaultOption);

    records.forEach(record => {

        const option = document.createElement("option");

        option.value = record.id;

        option.textContent =
            record[nameField] || record.name || "Unknown";

        select.appendChild(option);
    });
}
// Format PostgreSQL date
function formatDate(value) {
    if (!value) return "";

    // Date already in YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }

    const date = new Date(value);

    if (isNaN(date.getTime())) {
        return String(value);
    }

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const getPart = type =>
        parts.find(part => part.type === type)?.value;

    return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}





function getFilteredAttendance() {

    const search = attendanceSearch.value.trim().toLowerCase();
    const status = attendanceFilter.value;
    const selectedDate = attendanceDateFilter.value;
    const selectedClass = attendanceClassFilter.value;
    const selectedSubject = attendanceSubjectFilter.value;
    const selectedTeacher = attendanceTeacherFilter.value;

    return allAttendance.filter(record => {

        const className = record.section
            ? `${record.class_name} - ${record.section}`
            : record.class_name;

        const searchableValues = [
            record.roll_number,
            record.student_name,
            className,
            record.teacher_name,
            record.subject_name,
            record.subject_code
        ].map(value => String(value ?? "").toLowerCase());

        const matchesSearch = searchableValues.some(
            value => value.includes(search)
        );

        const matchesStatus =
            status === "all" || record.status === status;

        const matchesDate =
            !selectedDate ||
            formatDate(record.attendance_date) === selectedDate;

        const matchesClass =
            selectedClass !== "" &&
            String(record.class_id) === selectedClass;

        const matchesSubject =
            !selectedSubject ||
            String(record.subject_id) === selectedSubject;

        const matchesTeacher =
            !selectedTeacher ||
            String(record.teacher_id) === selectedTeacher;

        return (
            matchesSearch &&
            matchesStatus &&
            matchesDate &&
            matchesClass &&
            matchesSubject &&
            matchesTeacher
        );
    });
}





// Display attendance table
function displayAttendance() {
    updateAttendanceSummary();
    const records = getFilteredAttendance().sort((a, b) => {

    const classComparison = String(a.class_id).localeCompare(
        String(b.class_id),
        undefined,
        { numeric: true }
    );

    if (classComparison !== 0) {
        return classComparison;
    }

    return String(a.roll_number ?? "").localeCompare(
        String(b.roll_number ?? ""),
        undefined,
        { numeric: true }
    );
});

    const totalPages = Math.max(
        1,
        Math.ceil(records.length / recordsPerPage)
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const start = (currentPage - 1) * recordsPerPage;
    const pageRecords = records.slice(
        start,
        start + recordsPerPage
    );

    attendanceTableBody.replaceChildren();

    pageRecords.forEach(record => {
        const row = document.createElement("tr");

        
        const values = [
            record.roll_number ?? "-",
            record.student_name || "Unknown",
            record.section
                ? `${record.class_name} - ${record.section}`
                : record.class_name || "Unknown",
            record.teacher_name || "Unknown",
            record.subject_name || "Unknown",
            formatDate(record.attendance_date),
            record.status,
            record.remarks || "-"
        ];



        
        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            // Status column
            if (index === 6) {
                cell.classList.add("attendance-status");

                if (value === "Present") {
                    cell.classList.add("status-present");
                } else if (value === "Absent") {
                    cell.classList.add("status-absent");
                } else if (value === "Late") {
                    cell.classList.add("status-late");
                }
            }

            row.appendChild(cell);
        });


        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-button";
        editButton.addEventListener("click", () => {
            editAttendance(record);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";
        deleteButton.addEventListener("click", () => {
            deleteAttendance(record.id);
        });

        actionsCell.append(editButton, deleteButton);
        row.appendChild(actionsCell);

        attendanceTableBody.appendChild(row);
    });

    attendanceMessage.textContent =
    !attendanceClassFilter.value
        ? "Please select a class to view attendance."
        : records.length === 0
            ? "No attendance records found."
            : `Showing ${pageRecords.length} of ${records.length} records`;

    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

    prevPageButton.disabled = currentPage === 1;
    nextPageButton.disabled = currentPage === totalPages;
}


// Mark attendance
addAttendanceForm.addEventListener("submit", async event => {

    event.preventDefault();

    const attendanceData = {
        student_id: studentSelect.value,
        class_id: classSelect.value,
        teacher_id: teacherSelect.value,
        subject_id: subjectSelect.value,
        attendance_date: document.getElementById("attendanceDate").value,
        status: document.getElementById("attendanceStatus").value,
        remarks: document.getElementById("attendanceRemarks").value.trim()
    };


    // Validate required fields

    if (
        !attendanceData.student_id ||
        !attendanceData.class_id ||
        !attendanceData.teacher_id ||
        !attendanceData.subject_id ||
        !attendanceData.attendance_date ||
        !attendanceData.status
    ) {
        addAttendanceMessage.style.color = "#dc2626";

        addAttendanceMessage.textContent =
            "Please fill all required attendance fields";

        return;
    }


    // Prevent multiple submissions

    const submitButton = addAttendanceForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Saving...";

    addAttendanceMessage.textContent = "";


    try {

        const data = await apiRequest("/api/attendance", {
            method: "POST",
            body: JSON.stringify(attendanceData)
        });

        addAttendanceMessage.style.color = "#15803d";
        addAttendanceMessage.textContent = data.message;


        // Reset form and dependent dropdowns

        addAttendanceForm.reset();

        updateClassDropdowns();

        await loadAttendance();

    } catch (error) {

        addAttendanceMessage.style.color = "#dc2626";
        addAttendanceMessage.textContent = error.message;

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Mark Attendance";
    }
});


// Edit attendance
async function editAttendance(record) {
    const status = prompt(
        "Enter status (Present, Absent, Late):",
        record.status
    );

    if (status === null) return;

    const normalizedStatus = ["Present", "Absent", "Late"]
        .find(value => value.toLowerCase() === status.trim().toLowerCase());

    if (!normalizedStatus) {
        alert("Invalid status. Use Present, Absent or Late.");
        return;
    }

    const remarks = prompt(
        "Enter remarks:",
        record.remarks || ""
    );

    if (remarks === null) return;

    try {
        const data = await apiRequest(
            `/api/attendance/${record.id}`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status: normalizedStatus,
                    remarks
                })
            }
        );

        alert(data.message);
        await loadAttendance();

    } catch (error) {
        alert(error.message);
    }
}

// Delete attendance
async function deleteAttendance(id) {
    const confirmed = confirm(
        `Are you sure you want to delete attendance ID ${id}?`
    );

    if (!confirmed) return;

    try {
        const data = await apiRequest(
            `/api/attendance/${id}`,
            { method: "DELETE" }
        );

        alert(data.message);
        await loadAttendance();

    } catch (error) {
        alert(error.message);
    }
}

// Search
attendanceSearch.addEventListener("input", () => {
    currentPage = 1;
    displayAttendance();
});

// Filter
attendanceFilter.addEventListener("change", () => {
    currentPage = 1;
    displayAttendance();
});

// Pagination
prevPageButton.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        displayAttendance();
    }
});

nextPageButton.addEventListener("click", () => {
    const totalPages = Math.ceil(
        getFilteredAttendance().length / recordsPerPage
    );

    if (currentPage < totalPages) {
        currentPage++;
        displayAttendance();
    }
});

// Initialize
if (getToken()) {
    loadDropdowns();
    loadAttendance();
}


 // Set maximum attendance date to today (India)
function setAttendanceDateLimit() {
    const dateInput = document.getElementById("attendanceDate");

    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());

    dateInput.max = today;
}

function setAttendanceDateLimit() {
    const dateInput = document.getElementById("attendanceDate");

    const today = new Date();

    const indiaDate = new Date(
        today.toLocaleString("en-US", {
            timeZone: "Asia/Kolkata"
        })
    );

    const year = indiaDate.getFullYear();
    const month = String(indiaDate.getMonth() + 1).padStart(2, "0");
    const day = String(indiaDate.getDate()).padStart(2, "0");

    dateInput.max = `${year}-${month}-${day}`;
}

setAttendanceDateLimit();


// =========================================
// Date-wise Attendance Filter
// =========================================

attendanceDateFilter.addEventListener("change", () => {

    currentPage = 1;
    displayAttendance();

});

clearDateFilter.addEventListener("click", () => {

    attendanceDateFilter.value = "";
    currentPage = 1;
    displayAttendance();

});

// Select today's date by default
attendanceDateFilter.value = formatDate(new Date());
attendanceDateFilter.max = formatDate(new Date());

displayAttendance();

// Class-wise Attendance Filter

attendanceClassFilter.addEventListener("change", () => {

    updateAttendanceSubjectFilter();
    updateAttendanceTeacherFilter();

    currentPage = 1;
    displayAttendance();

});


// Load subjects according to selected class

function updateAttendanceSubjectFilter() {

    const selectedClass = attendanceClassFilter.value;
    const selectedSubject = attendanceSubjectFilter.value;

    const matchingAssignments = allAssignments.filter(
        record => String(record.class_id) === selectedClass
    );

    const uniqueSubjects = new Map();

    matchingAssignments.forEach(record => {

        uniqueSubjects.set(String(record.subject_id), {
            id: record.subject_id,
            name: record.subject_name
        });

    });

    const subjects = [...uniqueSubjects.values()];

    subjects.sort((a, b) =>
        a.name.localeCompare(b.name)
    );

    populateSelect(
        attendanceSubjectFilter,
        subjects,
        "name",
        "All Subjects"
    );

    attendanceSubjectFilter.disabled =
        !selectedClass || subjects.length === 0;
}

attendanceSubjectFilter.addEventListener("change", () => {

    updateAttendanceTeacherFilter();

    currentPage = 1;
    displayAttendance();

});


// Load teachers according to selected class and subject

function updateAttendanceTeacherFilter() {

    const selectedClass = attendanceClassFilter.value;
    const selectedSubject = attendanceSubjectFilter.value;

    const matchingAssignments = allAssignments.filter(record => {

        const matchesClass =
            String(record.class_id) === selectedClass;

        const matchesSubject =
            !selectedSubject ||
            String(record.subject_id) === selectedSubject;

        return matchesClass && matchesSubject;
    });

    const uniqueTeachers = new Map();

    matchingAssignments.forEach(record => {

        uniqueTeachers.set(String(record.teacher_id), {
            id: record.teacher_id,
            name: record.teacher_name
        });

    });

    const teachers = [...uniqueTeachers.values()];

    teachers.sort((a, b) =>
        a.name.localeCompare(b.name)
    );

    populateSelect(
        attendanceTeacherFilter,
        teachers,
        "name",
        "All Teachers"
    );

    attendanceTeacherFilter.disabled =
        !selectedClass || teachers.length === 0;
}

attendanceTeacherFilter.addEventListener("change", () => {

    currentPage = 1;
    displayAttendance();

});


// =========================================
// Dynamic Attendance Summary
// =========================================

function updateAttendanceSummary() {

    const selectedDate = attendanceDateFilter.value;
    const selectedClass = attendanceClassFilter.value;
    const selectedSubject = attendanceSubjectFilter.value;
    const selectedTeacher = attendanceTeacherFilter.value;

    const records = allAttendance.filter(record => {

        const matchesDate =
            !selectedDate ||
            formatDate(record.attendance_date) === selectedDate;

        const matchesClass =
            selectedClass !== "" &&
            String(record.class_id) === selectedClass;

        const matchesSubject =
            !selectedSubject ||
            String(record.subject_id) === selectedSubject;

        const matchesTeacher =
            !selectedTeacher ||
            String(record.teacher_id) === selectedTeacher;

        return (
            matchesDate &&
            matchesClass &&
            matchesSubject &&
            matchesTeacher
        );
    });

    totalAttendanceCount.textContent = records.length;

    presentAttendanceCount.textContent = records.filter(
        record => record.status === "Present"
    ).length;

    absentAttendanceCount.textContent = records.filter(
        record => record.status === "Absent"
    ).length;

    lateAttendanceCount.textContent = records.filter(
        record => record.status === "Late"
    ).length;
}
