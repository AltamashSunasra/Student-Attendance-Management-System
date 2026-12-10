
// DOM Elements
const studentsMessage = document.getElementById("studentsMessage");
const studentsTableBody = document.getElementById("studentsTableBody");
const studentSearch = document.getElementById("studentSearch");

const addStudentForm = document.getElementById("addStudentForm");
const addStudentMessage = document.getElementById("addStudentMessage");

const fullName = document.getElementById("fullName");
const studentEmail = document.getElementById("studentEmail");
const rollNumber = document.getElementById("rollNumber");

const studentDepartment = document.getElementById("studentDepartment");
const studentClass = document.getElementById("studentClass");

const studentDepartmentFilter = document.getElementById("studentDepartmentFilter");
const studentClassFilter = document.getElementById("studentClassFilter");

const studentFormTitle = document.getElementById("studentFormTitle");
const studentSubmitButton = document.getElementById("studentSubmitButton");
const cancelStudentEdit = document.getElementById("cancelStudentEdit");

const studentPassword = document.getElementById("studentPassword");
const studentPasswordSection = document.getElementById("studentPasswordSection");
const toggleStudentPassword = document.getElementById("toggleStudentPassword");
const studentPasswordEyeIcon = document.getElementById("studentPasswordEyeIcon");

const prevPageButton = document.getElementById("prevPage");
const nextPageButton = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");


// Store database records
let allStudents = [];
let allDepartments = [];
let allClasses = [];

let currentPage = 1;
const studentsPerPage = 10;

let editingStudentId = null;
let isBusy = false;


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


// Load Departments
async function loadDepartments() {

    const data = await apiRequest("/api/departments");

    allDepartments = data.departments || [];

    studentDepartment.replaceChildren(
        new Option("Select Department", "")
    );

    studentDepartmentFilter.replaceChildren(
        new Option("Select Department", "")
    );

    allDepartments.forEach(department => {

        const label =
            `${department.department_name} (${department.department_code})`;

        studentDepartment.add(
            new Option(label, department.id)
        );

        studentDepartmentFilter.add(
            new Option(label, department.id)
        );
    });
}


// Load Classes
async function loadClasses() {

    const data = await apiRequest("/api/classes");

    allClasses = data.classes || [];

    updateClassDropdown();
    updateClassFilter();
}


// Populate Department-wise Classes
function populateClassDropdown(select, departmentId) {

    select.replaceChildren(
        new Option("Select Class", "")
    );

    select.disabled = true;

    if (!departmentId) {
        return;
    }

    const filteredClasses = allClasses.filter(classItem =>
        String(classItem.department_id) === String(departmentId)
    );

    filteredClasses.forEach(classItem => {

        select.add(
            new Option(
                formatClass(classItem),
                classItem.id
            )
        );
    });

    if (filteredClasses.length === 0) {

        select.replaceChildren(
            new Option("No classes available", "")
        );

        return;
    }

    select.disabled = false;
}


// Update Add Student Class Dropdown
function updateClassDropdown() {

    populateClassDropdown(
        studentClass,
        studentDepartment.value
    );
}


// Update Student Records Class Filter
function updateClassFilter() {

    populateClassDropdown(
        studentClassFilter,
        studentDepartmentFilter.value
    );
}


// Load Students
async function loadStudents() {

    try {

        const data = await apiRequest("/api/students");

        allStudents = data.students || [];

        displayStudents();

    } catch (error) {

        allStudents = [];

        displayStudents();

        studentsMessage.textContent = error.message;
    }
}


// Filter and Sort Students
function getFilteredStudents() {

    const selectedDepartment =
        studentDepartmentFilter.value;

    const selectedClass =
        studentClassFilter.value;

    const searchValue =
        studentSearch.value.trim().toLowerCase();

    // Department and Class selection required
    if (!selectedDepartment || !selectedClass) {
        return [];
    }

    const filteredStudents = allStudents.filter(student => {

        const matchesDepartment =
            String(student.department_id) === selectedDepartment;

        const matchesClass =
            String(student.class_id) === selectedClass;

        const matchesSearch =
            [
                student.full_name,
                student.email,
                student.roll_number
            ].some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(searchValue)
            );

        return (
            matchesDepartment &&
            matchesClass &&
            matchesSearch
        );
    });

    // Numeric roll number ascending order
    filteredStudents.sort((a, b) => {

        const rollA = String(a.roll_number);
        const rollB = String(b.roll_number);

        if (rollA.length !== rollB.length) {
            return rollA.length - rollB.length;
        }

        return rollA.localeCompare(rollB);
    });

    return filteredStudents;
}


// Display Students
function displayStudents() {

    studentsTableBody.innerHTML = "";

    const students = getFilteredStudents();

    const totalPages = Math.max(
        1,
        Math.ceil(students.length / studentsPerPage)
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

    // No records or no class selected
    if (students.length === 0) {

        let message;

        if (!studentDepartmentFilter.value) {
            message = "Please select a department.";
        } else if (!studentClassFilter.value) {
            message = "Please select a class.";
        } else if (studentSearch.value.trim()) {
            message = "No matching students found.";
        } else {
            message = "No students found in this class.";
        }

        studentsMessage.textContent = message;

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = message;
        cell.style.textAlign = "center";

        row.appendChild(cell);
        studentsTableBody.appendChild(row);

        return;
    }

    const startIndex =
        (currentPage - 1) * studentsPerPage;

    const paginatedStudents = students.slice(
        startIndex,
        startIndex + studentsPerPage
    );

    paginatedStudents.forEach(student => {

        const row = document.createElement("tr");

        const className = student.section
            ? `${student.class_name} - ${student.section}`
            : student.class_name;

        const values = [
            student.roll_number,
            student.full_name,
            student.email,
            student.department_code || "-",
            className
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value ?? "";

            row.appendChild(cell);
        });

        // Actions
        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "edit-button";

        editButton.addEventListener("click", () => {
            editStudent(student);
        });

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteStudent(student);
        });

        actionsCell.appendChild(editButton);
        actionsCell.appendChild(deleteButton);

        row.appendChild(actionsCell);

        studentsTableBody.appendChild(row);
    });

    studentsMessage.textContent =
        `Showing ${startIndex + 1}–${startIndex + paginatedStudents.length} of ${students.length} students`;
}


// Password Visibility
function setPasswordVisibility(visible) {

    studentPassword.type =
        visible ? "text" : "password";

    const label =
        visible ? "Hide password" : "Show password";

    toggleStudentPassword.setAttribute(
        "aria-label",
        label
    );

    toggleStudentPassword.title = label;

    if (visible) {

        studentPasswordEyeIcon.innerHTML = `
            <path d="M3 3l18 18"></path>
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
            <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c7 0 10 7 10 7a13.5 13.5 0 0 1-2 3"></path>
            <path d="M6.2 6.2C3.4 8.1 2 12 2 12s3 7 10 7a10 10 0 0 0 5.8-1.8"></path>
        `;

    } else {

        studentPasswordEyeIcon.innerHTML = `
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        `;
    }
}


// Show / Hide Password
toggleStudentPassword.addEventListener("click", () => {

    setPasswordVisibility(
        studentPassword.type === "password"
    );
});


// Reset Student Form
function resetStudentForm() {

    editingStudentId = null;

    addStudentForm.reset();

    studentFormTitle.textContent = "Add New Student";

    studentSubmitButton.textContent = "Add Student";

    cancelStudentEdit.hidden = true;

    studentPasswordSection.hidden = false;

    studentPassword.disabled = false;
    studentPassword.required = true;

    setPasswordVisibility(false);

    updateClassDropdown();

    addStudentMessage.textContent = "";
}


// Edit Student
function editStudent(student) {

    if (isBusy) {
        return;
    }

    editingStudentId = student.id;

    fullName.value = student.full_name;

    studentEmail.value = student.email;

    rollNumber.value = student.roll_number;

    studentDepartment.value =
        String(student.department_id);

    updateClassDropdown();

    studentClass.value =
        String(student.class_id);

    // Edit mode does not require password
    studentPassword.value = "";
    studentPassword.required = false;
    studentPassword.disabled = true;

    setPasswordVisibility(false);

    studentPasswordSection.hidden = true;

    studentFormTitle.textContent = "Edit Student";

    studentSubmitButton.textContent = "Update Student";

    cancelStudentEdit.hidden = false;

    addStudentMessage.textContent = "";

    addStudentForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// Cancel Edit
cancelStudentEdit.addEventListener("click", () => {

    if (!isBusy) {
        resetStudentForm();
    }
});


// Add or Update Student
addStudentForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (isBusy) {
        return;
    }

    const selectedDepartment =
        studentDepartment.value;

    const selectedClass =
        studentClass.value;

    const normalizedRoll =
        rollNumber.value.trim().replace(/^0+/, "");

    addStudentMessage.style.color = "#dc2626";

    // Validate Department and Class
    const validClass = allClasses.some(classItem =>
        String(classItem.id) === selectedClass &&
        String(classItem.department_id) === selectedDepartment
    );

    if (!selectedDepartment || !selectedClass || !validClass) {

        addStudentMessage.textContent =
            "Please select a valid department and class.";

        return;
    }

    // Validate Roll Number
    if (!/^[1-9]\d*$/.test(normalizedRoll)) {

        addStudentMessage.textContent =
            "Roll number must be a positive whole number.";

        return;
    }

    const studentData = {
        full_name: fullName.value.trim(),
        email: studentEmail.value.trim(),
        roll_number: normalizedRoll,
        class_id: selectedClass
    };

    const isEditing = editingStudentId !== null;

    if (!isEditing) {

        studentData.password =
            studentPassword.value;
    }

    const url = isEditing
        ? `/api/students/${editingStudentId}`
        : "/api/students";

    const method = isEditing
        ? "PUT"
        : "POST";

    try {

        isBusy = true;

        studentSubmitButton.disabled = true;
        cancelStudentEdit.disabled = true;

        addStudentMessage.style.color = "#2563eb";

        addStudentMessage.textContent = isEditing
            ? "Updating student..."
            : "Adding student...";

        const data = await apiRequest(url, {
            method: method,
            body: JSON.stringify(studentData)
        });

        resetStudentForm();

        // Automatically display the saved student's class
        studentDepartmentFilter.value =
            selectedDepartment;

        updateClassFilter();

        studentClassFilter.value =
            selectedClass;

        studentSearch.value = "";

        currentPage = 1;

        addStudentMessage.style.color = "#15803d";

        addStudentMessage.textContent =
            data.message;

        await loadStudents();

    } catch (error) {

        addStudentMessage.style.color = "#dc2626";

        addStudentMessage.textContent =
            error.message;

    } finally {

        isBusy = false;

        studentSubmitButton.disabled = false;
        cancelStudentEdit.disabled = false;
    }
});


// Delete Student
async function deleteStudent(student) {

    if (isBusy) {
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete ${student.full_name}?\n\n` +
        `Roll Number: ${student.roll_number}\n` +
        `Class: ${student.class_name} - ${student.section || "No Section"}`
    );

    if (!confirmed) {
        return;
    }

    try {

        isBusy = true;

        studentSubmitButton.disabled = true;
        cancelStudentEdit.disabled = true;

        const data = await apiRequest(
            `/api/students/${student.id}`,
            {
                method: "DELETE"
            }
        );

        if (
            editingStudentId !== null &&
            String(editingStudentId) === String(student.id)
        ) {
            resetStudentForm();
        }

        alert(data.message);

        await loadStudents();

    } catch (error) {

        alert(error.message);

    } finally {

        isBusy = false;

        studentSubmitButton.disabled = false;
        cancelStudentEdit.disabled = false;
    }
}


// Add Student Department Change
studentDepartment.addEventListener("change", () => {

    updateClassDropdown();
});


// Records Department Filter Change
studentDepartmentFilter.addEventListener("change", () => {

    updateClassFilter();

    currentPage = 1;

    displayStudents();
});


// Records Class Filter Change
studentClassFilter.addEventListener("change", () => {

    currentPage = 1;

    displayStudents();
});


// Search Students
studentSearch.addEventListener("input", () => {

    currentPage = 1;

    displayStudents();
});


// Previous Page
prevPageButton.addEventListener("click", () => {

    if (currentPage > 1) {

        currentPage--;

        displayStudents();
    }
});


// Next Page
nextPageButton.addEventListener("click", () => {

    const totalPages = Math.ceil(
        getFilteredStudents().length / studentsPerPage
    );

    if (currentPage < totalPages) {

        currentPage++;

        displayStudents();
    }
});


// Initialize Students Page
async function initializePage() {

    studentSubmitButton.disabled = true;

    try {

        getToken();

        await loadDepartments();

        await loadClasses();

        resetStudentForm();

        await loadStudents();

        studentSubmitButton.disabled = false;

    } catch (error) {

        studentsMessage.textContent =
            error.message;

        addStudentMessage.style.color = "#dc2626";

        addStudentMessage.textContent =
            error.message;
    }
}


// Start Page
initializePage();
