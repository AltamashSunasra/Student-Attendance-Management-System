
// Assignment Management

const assignmentTeacher = document.getElementById("assignmentTeacher");
const assignmentClass = document.getElementById("assignmentClass");
const assignmentSubject = document.getElementById("assignmentSubject");

const addAssignmentForm = document.getElementById("addAssignmentForm");
const addAssignmentMessage = document.getElementById("addAssignmentMessage");
const assignmentsTableBody = document.getElementById("assignmentsTableBody");
const assignmentsMessage = document.getElementById("assignmentsMessage");
const assignmentSearch = document.getElementById("assignmentSearch");
let allAssignments = [];

let currentPage = 1;

const recordsPerPage = 10;

const prevPageButton = document.getElementById("prevPage");
const nextPageButton = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");

let editingAssignmentId = null;

const assignmentSubmitButton =
    document.getElementById("assignmentSubmitButton");

const cancelAssignmentEdit =
    document.getElementById("cancelAssignmentEdit");

const assignmentFormHeading =
    document.querySelector(".assignment-form-card h2");

// Get Admin Token

function getToken() {

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
        window.location.href = "/login.html";
        return null;
    }

    return token;
}


// Fetch Dropdown Data

async function fetchDropdownData(endpoint) {

    const token = getToken();

    if (!token) {
        throw new Error("Admin login required");
    }

    const response = await fetch(endpoint, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        window.location.href = "/login.html";
        throw new Error("Unauthorized access");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to load data");
    }

    return data;
}


// Load Teachers

async function loadTeachers() {

    const data = await fetchDropdownData("/api/teachers");

    assignmentTeacher.replaceChildren(
        new Option("Select Teacher", "")
    );

    data.teachers.forEach(teacher => {

        const option = document.createElement("option");

        option.value = teacher.id;
        option.textContent = teacher.full_name;

        assignmentTeacher.appendChild(option);
    });
}


// Load Classes

async function loadClasses() {

    const data = await fetchDropdownData("/api/classes");

    assignmentClass.replaceChildren(
        new Option("Select Class", "")
    );

    data.classes.forEach(record => {

        const option = document.createElement("option");

        option.value = record.id;

        option.textContent = record.section
            ? `${record.class_name} - ${record.section}`
            : record.class_name;

        assignmentClass.appendChild(option);
    });
}


// Load Subjects

async function loadSubjects() {

    const data = await fetchDropdownData("/api/subjects");

    assignmentSubject.replaceChildren(
        new Option("Select Subject", "")
    );

    data.subjects.forEach(subject => {

        const option = document.createElement("option");

        option.value = subject.id;

        option.textContent =
            `${subject.subject_name} (${subject.subject_code})`;

        assignmentSubject.appendChild(option);
    });
}


// Load All Dropdowns

async function loadDropdowns() {

    try {

        await Promise.all([
            loadTeachers(),
            loadClasses(),
            loadSubjects()
        ]);

    } catch (error) {

        addAssignmentMessage.style.color = "red";
        addAssignmentMessage.textContent = error.message;

        console.error("Dropdown Loading Error:", error);
    }
}



// Add New Assignment

addAssignmentForm.addEventListener("submit", async event => {

    event.preventDefault();

    const token = getToken();

    if (!token) {
        return;
    }

    const teacher_id = Number(assignmentTeacher.value);
    const class_id = Number(assignmentClass.value);
    const subject_id = Number(assignmentSubject.value);

    addAssignmentMessage.textContent = "";

    // Validate Selected Values

    if (
        !Number.isSafeInteger(teacher_id) || teacher_id <= 0 ||
        !Number.isSafeInteger(class_id) || class_id <= 0 ||
        !Number.isSafeInteger(subject_id) || subject_id <= 0
    ) {

        addAssignmentMessage.style.color = "red";

        addAssignmentMessage.textContent =
            "Please select a valid Teacher, Class and Subject.";

        return;
    }

    const submitButton =
        addAssignmentForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;

    try {

        const isEditing = editingAssignmentId !== null;

        const endpoint = isEditing
            ? `/api/assignments/${editingAssignmentId}`
            : "/api/assignments";

        const response = await fetch(endpoint, {

            method: isEditing ? "PUT" : "POST",

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },

            body: JSON.stringify({
                teacher_id,
                class_id,
                subject_id
            })
        });

        if (response.status === 401 || response.status === 403) {

            sessionStorage.removeItem("adminToken");

            window.location.href = "/login.html";

            return;
        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Failed to create assignment"
            );
        }

        addAssignmentMessage.textContent =
            data.message || (
                isEditing
                    ? "Assignment updated successfully"
                    : "Assignment created successfully"
            );

        resetAssignmentForm();

        await loadAssignments();

    } catch (error) {

        addAssignmentMessage.style.color = "red";

        addAssignmentMessage.textContent = error.message;

        console.error("Add Assignment Error:", error);

    } finally {

        submitButton.disabled = false;
    }
});



// Fetch All Assignments

async function loadAssignments() {

    try {

        const data = await fetchDropdownData("/api/assignments");

        allAssignments = data.assignments || [];

        displayAssignments();

    } catch (error) {

        assignmentsMessage.style.color = "red";
        assignmentsMessage.textContent = error.message;

        console.error("Fetch Assignments Error:", error);
    }
}


// Display Assignment Records


function displayAssignments() {

    const searchValue = assignmentSearch.value
        .trim()
        .toLowerCase();

    const filteredAssignments = allAssignments.filter(record => {

        const searchableText = [
            record.id,
            record.teacher_name,
            record.class_name,
            record.section,
            record.subject_name,
            record.subject_code
        ].join(" ").toLowerCase();

        return searchableText.includes(searchValue);
    });

// Calculate Pagination

const totalPages = Math.max(
    1,
    Math.ceil(filteredAssignments.length / recordsPerPage)
);

currentPage = Math.min(currentPage, totalPages);

const start = (currentPage - 1) * recordsPerPage;

const pageRecords = filteredAssignments.slice(
    start,
    start + recordsPerPage
);


// Update Pagination Controls

pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

prevPageButton.disabled = currentPage === 1;

nextPageButton.disabled = currentPage === totalPages;

    assignmentsTableBody.replaceChildren();

    assignmentsMessage.style.color = "";

    if (filteredAssignments.length === 0) {

        assignmentsMessage.textContent =
            "No assignments found.";

        return;
    }

    assignmentsMessage.textContent =
        `Total Assignments: ${filteredAssignments.length}`;

    pageRecords.forEach(record => {


        const row = document.createElement("tr");

        const values = [
            record.id,
            record.teacher_name || "-",
            record.class_name || "-",
            record.section || "-",
            record.subject_name || "-",
            record.subject_code || "-"
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });


        // Actions Column

        const actionsCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "edit-button";

        editButton.addEventListener("click", () => {
            startEditAssignment(record);
        });

        
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteAssignment(record);
        });

        actionsCell.appendChild(editButton);
        actionsCell.appendChild(deleteButton);

        row.appendChild(actionsCell);


        assignmentsTableBody.appendChild(row);
    });
}


// Start Editing Assignment

function startEditAssignment(record) {

    editingAssignmentId = record.id;

    assignmentTeacher.value = String(record.teacher_id);
    assignmentClass.value = String(record.class_id);
    assignmentSubject.value = String(record.subject_id);

    assignmentFormHeading.textContent = "Edit Assignment";

    assignmentSubmitButton.textContent = "Update Assignment";

    cancelAssignmentEdit.hidden = false;

    addAssignmentMessage.textContent = "";

    addAssignmentForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// Reset Assignment Form

function resetAssignmentForm() {

    editingAssignmentId = null;

    addAssignmentForm.reset();

    assignmentFormHeading.textContent = "Add New Assignment";

    assignmentSubmitButton.textContent = "Add Assignment";

    cancelAssignmentEdit.hidden = true;
}


// Cancel Editing

cancelAssignmentEdit.addEventListener("click", () => {

    resetAssignmentForm();

    addAssignmentMessage.textContent = "";
});


// Delete Assignment

async function deleteAssignment(record) {

    const token = getToken();

    if (!token) {
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete this assignment?\n\n` +
        `Teacher: ${record.teacher_name}\n` +
        `Class: ${record.class_name} - ${record.section || "-"}\n` +
        `Subject: ${record.subject_name}`
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(
            `/api/assignments/${record.id}`,
            {
                method: "DELETE",

                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (response.status === 401 || response.status === 403) {

            sessionStorage.removeItem("adminToken");

            window.location.href = "/login.html";

            return;
        }

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.message || "Failed to delete assignment"
            );
        }

        if (String(editingAssignmentId) === String(record.id)) {
            resetAssignmentForm();
        }

        await loadAssignments();

        assignmentsMessage.style.color = "green";

        assignmentsMessage.textContent =
            data.message || "Assignment deleted successfully";

    } catch (error) {

        assignmentsMessage.style.color = "red";

        assignmentsMessage.textContent = error.message;

        console.error("Delete Assignment Error:", error);
    }
}

// Assignment Search

assignmentSearch.addEventListener("input", () => {

    currentPage = 1;

    displayAssignments();
});


// Previous Page

prevPageButton.addEventListener("click", () => {

    if (currentPage > 1) {

        currentPage--;

        displayAssignments();
    }
});


// Next Page

nextPageButton.addEventListener("click", () => {

    if (!nextPageButton.disabled) {

        currentPage++;

        displayAssignments();
    }
});


// Initialize

if (getToken()) {
    loadDropdowns();
    loadAssignments();
}
