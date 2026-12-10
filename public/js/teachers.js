
// DOM Elements
const teachersMessage = document.getElementById("teachersMessage");
const teachersTableBody = document.getElementById("teachersTableBody");
const teacherSearch = document.getElementById("teacherSearch");

const addTeacherForm = document.getElementById("addTeacherForm");
const addTeacherMessage = document.getElementById("addTeacherMessage");

const fullName = document.getElementById("fullName");
const teacherEmail = document.getElementById("teacherEmail");
const employeeId = document.getElementById("employeeId");

const teacherFormTitle = document.getElementById("teacherFormTitle");
const teacherSubmitButton = document.getElementById("teacherSubmitButton");
const cancelTeacherEdit = document.getElementById("cancelTeacherEdit");

const teacherPassword = document.getElementById("teacherPassword");
const teacherPasswordSection = document.getElementById("teacherPasswordSection");
const toggleTeacherPassword = document.getElementById("toggleTeacherPassword");
const teacherPasswordEyeIcon = document.getElementById("teacherPasswordEyeIcon");

const teacherAssignmentFilter = document.getElementById("teacherAssignmentFilter");
const teacherDepartmentFilter = document.getElementById("teacherDepartmentFilter");
const teacherClassFilter = document.getElementById("teacherClassFilter");
const teacherSubjectFilter = document.getElementById("teacherSubjectFilter");

const prevPageButton = document.getElementById("prevPage");
const nextPageButton = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");


// Store Database Records
let allTeachers = [];
let allDepartments = [];
let allClasses = [];
let allAssignments = [];

let currentPage = 1;
const teachersPerPage = 10;

let editingTeacherId = null;
let isBusy = false;
let isReady = false;


// Get Admin Token
function getToken() {

    const token = sessionStorage.getItem("adminToken");

    if (!token) {

        window.location.href = "/login.html";

        throw new Error("Please login first.");
    }

    return token;
}


// Common API Request
async function apiRequest(url, options = {}) {

    const token = getToken();

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            "Authorization": `Bearer ${token}`
        }
    });

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        sessionStorage.removeItem("adminToken");

        window.location.href = "/login.html";

        throw new Error("Session expired. Please login again.");
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Request failed."
        );
    }

    return data;
}


// Format Class Name
function formatClass(classItem) {

    const section = classItem.section
        ? ` - ${classItem.section}`
        : "";

    return `${classItem.class_name}${section} (${classItem.academic_year})`;
}


// Find Class by ID
function findClass(classId) {

    return allClasses.find(classItem =>
        String(classItem.id) === String(classId)
    );
}


// Find Department by ID
function findDepartment(departmentId) {

    return allDepartments.find(department =>
        String(department.id) === String(departmentId)
    );
}


// Get Teacher Assignments
function getTeacherAssignments(teacherId) {

    return allAssignments.filter(assignment =>
        String(assignment.teacher_id) === String(teacherId)
    );
}


// Load Departments
async function loadDepartments() {

    const data = await apiRequest("/api/departments");

    allDepartments = data.departments || [];

    teacherDepartmentFilter.replaceChildren(
        new Option("All Departments", "")
    );

    allDepartments.forEach(department => {

        const label =
            `${department.department_name} (${department.department_code})`;

        teacherDepartmentFilter.add(
            new Option(label, department.id)
        );
    });
}


// Load Classes
async function loadClasses() {

    const data = await apiRequest("/api/classes");

    allClasses = data.classes || [];
}


// Load Assignments
async function loadAssignments() {

    const data = await apiRequest("/api/assignments");

    allAssignments = data.assignments || [];
}


// Load Teachers
async function loadTeachers() {

    const data = await apiRequest("/api/teachers");

    allTeachers = data.teachers || [];
}


// Update Class Filter
function updateClassFilter() {

    const selectedDepartment =
        teacherDepartmentFilter.value;

    teacherClassFilter.replaceChildren(
        new Option("All Classes", "")
    );

    teacherClassFilter.disabled = true;

    if (!selectedDepartment) {
        return;
    }

    const filteredClasses = allClasses.filter(classItem =>
        String(classItem.department_id) === selectedDepartment
    );

    filteredClasses.forEach(classItem => {

        teacherClassFilter.add(
            new Option(
                formatClass(classItem),
                classItem.id
            )
        );
    });

    if (filteredClasses.length === 0) {

        teacherClassFilter.replaceChildren(
            new Option("No classes available", "")
        );

        return;
    }

    teacherClassFilter.disabled = false;
}


// Update Subject Filter
function updateSubjectFilter() {

    const selectedClass =
        teacherClassFilter.value;

    teacherSubjectFilter.replaceChildren(
        new Option("All Subjects", "")
    );

    teacherSubjectFilter.disabled = true;

    if (!selectedClass) {
        return;
    }

    const subjectMap = new Map();

    allAssignments
        .filter(assignment =>
            String(assignment.class_id) === selectedClass
        )
        .forEach(assignment => {

            const subjectId =
                String(assignment.subject_id);

            if (!subjectMap.has(subjectId)) {

                subjectMap.set(subjectId, {
                    id: subjectId,
                    name: assignment.subject_name,
                    code: assignment.subject_code
                });
            }
        });

    const subjects = Array.from(
        subjectMap.values()
    );

    subjects.sort((a, b) =>
        String(a.name || "").localeCompare(
            String(b.name || "")
        )
    );

    subjects.forEach(subject => {

        const label = subject.code
            ? `${subject.name} (${subject.code})`
            : subject.name;

        teacherSubjectFilter.add(
            new Option(label, subject.id)
        );
    });

    if (subjects.length === 0) {

        teacherSubjectFilter.replaceChildren(
            new Option("No assigned subjects", "")
        );

        return;
    }

    teacherSubjectFilter.disabled = false;
}


// Check Assignment Against Selected Filters
function matchesAssignmentFilters(assignment) {

    const selectedDepartment =
        teacherDepartmentFilter.value;

    const selectedClass =
        teacherClassFilter.value;

    const selectedSubject =
        teacherSubjectFilter.value;

    const classItem =
        findClass(assignment.class_id);

    const matchesDepartment =
        !selectedDepartment ||
        (
            classItem &&
            String(classItem.department_id) === selectedDepartment
        );

    const matchesClass =
        !selectedClass ||
        String(assignment.class_id) === selectedClass;

    const matchesSubject =
        !selectedSubject ||
        String(assignment.subject_id) === selectedSubject;

    return (
        matchesDepartment &&
        matchesClass &&
        matchesSubject
    );
}


// Get Filtered Teachers
function getFilteredTeachers() {

    const searchValue =
        teacherSearch.value.trim().toLowerCase();

    const assignmentStatus =
        teacherAssignmentFilter.value;

    const hasRelationshipFilters = Boolean(
        teacherDepartmentFilter.value ||
        teacherClassFilter.value ||
        teacherSubjectFilter.value
    );

    const filteredTeachers = allTeachers.filter(teacher => {

        const matchesSearch = [
            teacher.full_name,
            teacher.email,
            teacher.employee_id
        ].some(value =>
            String(value || "")
                .toLowerCase()
                .includes(searchValue)
        );

        if (!matchesSearch) {
            return false;
        }

        const assignments =
            getTeacherAssignments(teacher.id);

        const isAssigned =
            assignments.length > 0;

        if (
            assignmentStatus === "assigned" &&
            !isAssigned
        ) {
            return false;
        }

        if (
            assignmentStatus === "unassigned" &&
            isAssigned
        ) {
            return false;
        }

        if (hasRelationshipFilters) {

            return assignments.some(
                matchesAssignmentFilters
            );
        }

        return true;
    });

    // Natural Employee ID Sorting
    filteredTeachers.sort((a, b) => {

        return String(a.employee_id || "").localeCompare(
            String(b.employee_id || ""),
            undefined,
            {
                numeric: true,
                sensitivity: "base"
            }
        );
    });

    return filteredTeachers;
}


// Get Teacher Departments
function getTeacherDepartments(assignments) {

    const departmentNames = new Set();

    assignments.forEach(assignment => {

        const classItem =
            findClass(assignment.class_id);

        if (!classItem) {
            return;
        }

        const department =
            findDepartment(classItem.department_id);

        if (department) {

            departmentNames.add(
                department.department_code ||
                department.department_name
            );
        }
    });

    return Array.from(departmentNames)
        .sort((a, b) => a.localeCompare(b))
        .join(", ") || "-";
}


// Get Teacher Subjects
function getTeacherSubjects(assignments) {

    const subjectMap = new Map();

    assignments.forEach(assignment => {

        const subjectId =
            String(assignment.subject_id);

        const subjectLabel = assignment.subject_code
            ? `${assignment.subject_name} (${assignment.subject_code})`
            : assignment.subject_name;

        if (subjectLabel) {

            subjectMap.set(
                subjectId,
                subjectLabel
            );
        }
    });

    return Array.from(subjectMap.values())
        .sort((a, b) => a.localeCompare(b))
        .join(", ") || "Unassigned";
}


// Display Teachers
function displayTeachers() {

    if (!isReady) {
        return;
    }

    teachersTableBody.innerHTML = "";

    const teachers = getFilteredTeachers();

    const totalPages = Math.max(
        1,
        Math.ceil(teachers.length / teachersPerPage)
    );

    currentPage = Math.max(
        1,
        Math.min(currentPage, totalPages)
    );

    pageInfo.textContent =
        `Page ${currentPage} of ${totalPages}`;

    prevPageButton.disabled =
        currentPage === 1;

    nextPageButton.disabled =
        currentPage >= totalPages;

    // Empty Records
    if (teachers.length === 0) {

        const message = allTeachers.length === 0
            ? "No teachers found."
            : "No matching teachers found.";

        teachersMessage.textContent = message;

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = message;
        cell.style.textAlign = "center";

        row.appendChild(cell);

        teachersTableBody.appendChild(row);

        return;
    }

    const startIndex =
        (currentPage - 1) * teachersPerPage;

    const paginatedTeachers = teachers.slice(
        startIndex,
        startIndex + teachersPerPage
    );

    paginatedTeachers.forEach(teacher => {

        const row = document.createElement("tr");

        const assignments =
            getTeacherAssignments(teacher.id)
                .filter(matchesAssignmentFilters);

        const values = [
            teacher.employee_id,
            teacher.full_name,
            teacher.email,
            getTeacherDepartments(assignments),
            getTeacherSubjects(assignments)
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value ?? "";

            row.appendChild(cell);
        });

        // Actions Column
        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "edit-button";

        editButton.addEventListener("click", () => {

            editTeacher(teacher);
        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {

            deleteTeacher(teacher);
        });

        actionsCell.appendChild(editButton);
        actionsCell.appendChild(deleteButton);

        row.appendChild(actionsCell);

        teachersTableBody.appendChild(row);
    });

    teachersMessage.textContent =
        `Showing ${startIndex + 1}–${startIndex + paginatedTeachers.length} of ${teachers.length} teachers`;
}


// Password Visibility
function setPasswordVisibility(visible) {

    teacherPassword.type =
        visible ? "text" : "password";

    const label =
        visible ? "Hide password" : "Show password";

    toggleTeacherPassword.setAttribute(
        "aria-label",
        label
    );

    toggleTeacherPassword.title = label;

    if (visible) {

        teacherPasswordEyeIcon.innerHTML = `
            <path d="M3 3l18 18"></path>
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
            <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c7 0 10 7 10 7a13.5 13.5 0 0 1-2 3"></path>
            <path d="M6.2 6.2C3.4 8.1 2 12 2 12s3 7 10 7a10 10 0 0 0 5.8-1.8"></path>
        `;

    } else {

        teacherPasswordEyeIcon.innerHTML = `
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        `;
    }
}


// Show / Hide Password
toggleTeacherPassword.addEventListener("click", () => {

    setPasswordVisibility(
        teacherPassword.type === "password"
    );
});


// Reset Teacher Form
function resetTeacherForm() {

    editingTeacherId = null;

    addTeacherForm.reset();

    teacherFormTitle.textContent =
        "Add New Teacher";

    teacherSubmitButton.textContent =
        "Add Teacher";

    cancelTeacherEdit.hidden = true;

    teacherPasswordSection.hidden = false;

    teacherPassword.disabled = false;
    teacherPassword.required = true;

    setPasswordVisibility(false);

    addTeacherMessage.textContent = "";
}


// Edit Teacher
function editTeacher(teacher) {

    if (isBusy || !isReady) {
        return;
    }

    editingTeacherId = teacher.id;

    fullName.value =
        teacher.full_name;

    teacherEmail.value =
        teacher.email;

    employeeId.value =
        teacher.employee_id;

    teacherPassword.value = "";

    teacherPassword.required = false;
    teacherPassword.disabled = true;

    setPasswordVisibility(false);

    teacherPasswordSection.hidden = true;

    teacherFormTitle.textContent =
        "Edit Teacher";

    teacherSubmitButton.textContent =
        "Update Teacher";

    cancelTeacherEdit.hidden = false;

    addTeacherMessage.textContent = "";

    addTeacherForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// Cancel Edit
cancelTeacherEdit.addEventListener("click", () => {

    if (!isBusy) {

        resetTeacherForm();
    }
});


// Set Form Busy State
function setBusyState(busy) {

    isBusy = busy;

    teacherSubmitButton.disabled =
        busy || !isReady;

    cancelTeacherEdit.disabled = busy;

    fullName.disabled = busy;
    teacherEmail.disabled = busy;
    employeeId.disabled = busy;

    teacherPassword.disabled =
        busy || editingTeacherId !== null;

    toggleTeacherPassword.disabled = busy;
}


// Refresh Teacher Records
async function refreshTeacherRecords() {

    try {

        await loadTeachers();

        displayTeachers();

    } catch (error) {

        allTeachers = [];

        displayTeachers();

        teachersMessage.textContent =
            "Unable to refresh teacher records. Please reload the page.";
    }
}


// Reset Records Filters
function resetTeacherFilters() {

    teacherSearch.value = "";

    teacherAssignmentFilter.value = "";

    teacherDepartmentFilter.value = "";
    teacherDepartmentFilter.disabled = false;

    updateClassFilter();

    updateSubjectFilter();

    currentPage = 1;
}


// Add or Update Teacher
addTeacherForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (isBusy || !isReady) {
        return;
    }

    const isEditing =
        editingTeacherId !== null;

    const teacherData = {
        full_name: fullName.value.trim(),
        email: teacherEmail.value.trim().toLowerCase(),
        employee_id: employeeId.value.trim().toUpperCase()
    };

    if (!isEditing) {

        teacherData.password =
            teacherPassword.value;
    }

    const url = isEditing
        ? `/api/teachers/${editingTeacherId}`
        : "/api/teachers";

    const method = isEditing
        ? "PUT"
        : "POST";

    try {

        setBusyState(true);

        addTeacherMessage.style.color =
            "#2563eb";

        addTeacherMessage.textContent = isEditing
            ? "Updating teacher..."
            : "Adding teacher...";

        const data = await apiRequest(url, {
            method: method,
            body: JSON.stringify(teacherData)
        });

        resetTeacherForm();

        // Newly created teachers are unassigned.
        // Clear filters after adding a new teacher.
        if (!isEditing) {

            resetTeacherFilters();
        }

        addTeacherMessage.style.color =
            "#15803d";

        addTeacherMessage.textContent =
            data.message;

        await refreshTeacherRecords();

        // Locate the saved teacher if visible.
        const filteredTeachers =
            getFilteredTeachers();

        const savedIndex =
            filteredTeachers.findIndex(teacher =>
                String(teacher.id) === String(data.teacher?.id)
            );

        if (savedIndex !== -1) {

            currentPage =
                Math.floor(savedIndex / teachersPerPage) + 1;

            displayTeachers();
        }

    } catch (error) {

        addTeacherMessage.style.color =
            "#dc2626";

        addTeacherMessage.textContent =
            error.message;

    } finally {

        setBusyState(false);
    }
});


// Delete Teacher
async function deleteTeacher(teacher) {

    if (isBusy || !isReady) {
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete ${teacher.full_name}?\n\n` +
        `Employee ID: ${teacher.employee_id}`
    );

    if (!confirmed) {
        return;
    }

    try {

        setBusyState(true);

        const data = await apiRequest(
            `/api/teachers/${teacher.id}`,
            {
                method: "DELETE"
            }
        );

        if (
            editingTeacherId !== null &&
            String(editingTeacherId) === String(teacher.id)
        ) {

            resetTeacherForm();
        }

        alert(data.message);

        await refreshTeacherRecords();

    } catch (error) {

        alert(error.message);

    } finally {

        setBusyState(false);
    }
}


// Assignment Status Filter
teacherAssignmentFilter.addEventListener("change", () => {

    if (teacherAssignmentFilter.value === "unassigned") {

        teacherDepartmentFilter.value = "";

        updateClassFilter();

        updateSubjectFilter();

        teacherDepartmentFilter.disabled = true;

    } else {

        teacherDepartmentFilter.disabled = false;
    }

    currentPage = 1;

    displayTeachers();
});


// Department Filter
teacherDepartmentFilter.addEventListener("change", () => {

    updateClassFilter();

    updateSubjectFilter();

    currentPage = 1;

    displayTeachers();
});


// Class Filter
teacherClassFilter.addEventListener("change", () => {

    updateSubjectFilter();

    currentPage = 1;

    displayTeachers();
});


// Subject Filter
teacherSubjectFilter.addEventListener("change", () => {

    currentPage = 1;

    displayTeachers();
});


// Search Teachers
teacherSearch.addEventListener("input", () => {

    currentPage = 1;

    displayTeachers();
});


// Previous Page
prevPageButton.addEventListener("click", () => {

    if (currentPage > 1) {

        currentPage--;

        displayTeachers();
    }
});


// Next Page
nextPageButton.addEventListener("click", () => {

    const totalPages = Math.ceil(
        getFilteredTeachers().length / teachersPerPage
    );

    if (currentPage < totalPages) {

        currentPage++;

        displayTeachers();
    }
});


// Initialize Teacher Management
async function initializePage() {

    teacherSubmitButton.disabled = true;

    try {

        getToken();

        await Promise.all([
            loadDepartments(),
            loadClasses(),
            loadAssignments(),
            loadTeachers()
        ]);

        resetTeacherForm();

        resetTeacherFilters();

        teacherDepartmentFilter.disabled = false;

        isReady = true;

        displayTeachers();

        setBusyState(false);

    } catch (error) {

        teachersMessage.textContent =
            error.message;

        addTeacherMessage.style.color =
            "#dc2626";

        addTeacherMessage.textContent =
            error.message;

        prevPageButton.disabled = true;
        nextPageButton.disabled = true;
    }
}


// Start Page
initializePage();
