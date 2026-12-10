
// =====================================
// Classes Management
// =====================================


// DOM Elements

const classesTableBody =
    document.getElementById("classesTableBody");

const classesMessage =
    document.getElementById("classesMessage");

const classSearch =
    document.getElementById("classSearch");

const classDepartment =
    document.getElementById("classDepartment");

const classDepartmentFilter =
    document.getElementById("classDepartmentFilter");

const prevPageButton =
    document.getElementById("prevPage");

const nextPageButton =
    document.getElementById("nextPage");

const pageInfo =
    document.getElementById("pageInfo");

const addClassForm =
    document.getElementById("addClassForm");

const addClassMessage =
    document.getElementById("addClassMessage");


// Global Variables

let allClasses = [];

let allDepartments = [];

let currentPage = 1;

const recordsPerPage = 10;

const classFormTitle =
    document.getElementById("classFormTitle");

const classSubmitButton =
    document.getElementById("classSubmitButton");

const cancelClassEdit =
    document.getElementById("cancelClassEdit");

let editingClassId = null;


// =====================================
// Authentication
// =====================================

function getToken() {

    const token =
        sessionStorage.getItem("adminToken");

    if (!token) {

        window.location.href = "/login.html";

        return null;

    }

    return token;

}


// =====================================
// API Request
// =====================================

async function apiRequest(url, options = {}) {

    const token = getToken();

    if (!token) {

        throw new Error("Please login again");

    }

    const response = await fetch(url, {

        ...options,

        headers: {

            "Content-Type": "application/json",

            ...options.headers,

            Authorization: `Bearer ${token}`

        }

    });

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        sessionStorage.removeItem("adminToken");

        window.location.href = "/login.html";

        throw new Error("Session expired or access denied");

    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Request failed"
        );

    }

    return data;

}


// =====================================
// Load Departments
// =====================================

async function loadDepartments() {

    const data = await apiRequest(
        "/api/departments"
    );

    allDepartments = data.departments || [];

    classDepartment.replaceChildren(
        new Option("Select Department", "")
    );

    classDepartmentFilter.replaceChildren(
        new Option("All Departments", "")
    );

    allDepartments.forEach(department => {

        const label =
            `${department.department_name} (${department.department_code})`;

        classDepartment.add(
            new Option(label, department.id)
        );

        classDepartmentFilter.add(
            new Option(label, department.id)
        );

    });

}


// =====================================
// Load Classes
// =====================================

async function loadClasses() {

    try {

        const data = await apiRequest(
            "/api/classes"
        );

        allClasses = data.classes || [];

        displayClasses();

    } catch (error) {

        classesMessage.textContent =
            error.message;

    }

}


// =====================================
// Filter and Search Classes
// =====================================

function getFilteredClasses() {

    const search =
        classSearch.value.trim().toLowerCase();

    const selectedDepartment =
        classDepartmentFilter.value;

    return allClasses.filter(record => {

        const matchesDepartment =
            !selectedDepartment ||

            String(record.department_id) ===
            selectedDepartment;

        const matchesSearch = [

            record.department_name,

            record.department_code,

            record.class_name,

            record.section,

            record.academic_year

        ].some(value =>

            String(value ?? "")
                .toLowerCase()
                .includes(search)

        );

        return matchesDepartment && matchesSearch;

    });

}


// =====================================
// Display Classes
// =====================================

function displayClasses() {

    const filteredClasses =
        getFilteredClasses();

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredClasses.length /
            recordsPerPage
        )

    );

    currentPage = Math.min(
        currentPage,
        totalPages
    );

    const start =
        (currentPage - 1) * recordsPerPage;

    const pageRecords =
        filteredClasses.slice(
            start,
            start + recordsPerPage
        );

    pageInfo.textContent =
        `Page ${currentPage} of ${totalPages}`;

    prevPageButton.disabled =
        currentPage === 1;

    nextPageButton.disabled =
        currentPage >= totalPages;

    classesTableBody.replaceChildren();

    if (filteredClasses.length === 0) {

        classesMessage.textContent =
            "No classes found.";

        const row =
            document.createElement("tr");

        const cell =
            document.createElement("td");

        cell.colSpan = 5;

        cell.textContent =
            "No classes found";

        cell.style.textAlign = "center";

        row.appendChild(cell);

        classesTableBody.appendChild(row);

        return;

    }

    classesMessage.textContent =
        `Showing ${filteredClasses.length} of ${allClasses.length} classes`;


    pageRecords.forEach(record => {

        const row =
            document.createElement("tr");

        const values = [

            record.department_code || "Unassigned",

            record.class_name,

            record.section || "-",

            record.academic_year

        ];

        values.forEach(value => {

            const cell =
                document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });


        // Actions Column

        const actionsCell =
            document.createElement("td");


        // Edit Button

        const editButton =
            document.createElement("button");

        editButton.type = "button";

        editButton.textContent = "Edit";

        editButton.className = "edit-button";

        editButton.addEventListener("click", () => {

            editClass(record);

        });


        // Delete Button

        const deleteButton =
            document.createElement("button");

        deleteButton.type = "button";

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {

            deleteClass(record);

        });

        actionsCell.appendChild(editButton);

        actionsCell.appendChild(deleteButton);

        row.appendChild(actionsCell);

        classesTableBody.appendChild(row);

    });

}


// =====================================
// Add New Class
// =====================================

addClassForm.addEventListener("submit", async event => {

    event.preventDefault();

    const classData = {
        department_id: classDepartment.value,

        class_name:
            document.getElementById("className")
                .value.trim(),

        section:
            document.getElementById("classSection")
                .value.trim().toUpperCase(),

        academic_year:
            document.getElementById("academicYear")
                .value.trim()
    };

    if (!classData.department_id) {
        addClassMessage.textContent =
            "Please select a department";

        addClassMessage.style.color = "red";
        return;
    }

    if (
        !classData.class_name ||
        !classData.academic_year
    ) {
        addClassMessage.textContent =
            "Class name and academic year are required";

        addClassMessage.style.color = "red";
        return;
    }

    const isEditing = editingClassId !== null;

    const url = isEditing
        ? `/api/classes/${editingClassId}`
        : "/api/classes";

    const method = isEditing ? "PUT" : "POST";

    classSubmitButton.disabled = true;
    cancelClassEdit.disabled = true;

    try {

        const data = await apiRequest(url, {
            method: method,
            body: JSON.stringify(classData)
        });

        resetClassForm();

        addClassMessage.textContent = data.message;
        addClassMessage.style.color = "green";

        classDepartmentFilter.value =
            classData.department_id;

        classSearch.value = "";

        currentPage = 1;

        await loadClasses();

    } catch (error) {

        addClassMessage.textContent = error.message;
        addClassMessage.style.color = "red";

    } finally {

        classSubmitButton.disabled = false;
        cancelClassEdit.disabled = false;

    }

});


// =====================================
// Edit Class
// =====================================

function editClass(record) {

    if (classSubmitButton.disabled) return;

    editingClassId = record.id;

    classDepartment.value =
        record.department_id || "";

    document.getElementById("className").value =
        record.class_name;

    document.getElementById("classSection").value =
        record.section || "";

    document.getElementById("academicYear").value =
        record.academic_year;

    classFormTitle.textContent = "Edit Class";

    classSubmitButton.textContent = "Update Class";

    cancelClassEdit.hidden = false;

    addClassMessage.textContent = "";

    addClassForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}

// Reset Class Form

function resetClassForm() {

    editingClassId = null;

    addClassForm.reset();

    classFormTitle.textContent = "Add New Class";

    classSubmitButton.textContent = "Add Class";

    cancelClassEdit.hidden = true;

    addClassMessage.textContent = "";

}


// Cancel Edit

cancelClassEdit.addEventListener("click", () => {

    resetClassForm();

});


// =====================================
// Delete Class
// =====================================

async function deleteClass(record) {

    const classLabel = [

        record.department_code,

        record.class_name,

        record.section,

        record.academic_year

    ].filter(Boolean).join(" - ");

    const confirmed = confirm(

        `Are you sure you want to delete "${classLabel}"?`

    );

    if (!confirmed) return;

    try {

        const data = await apiRequest(
            `/api/classes/${record.id}`,
            {

                method: "DELETE"

            }
        );

        if (String(editingClassId) === String(record.id)) {
            resetClassForm();
        }

        alert(data.message);

        await loadClasses();

    } catch (error) {

        alert(error.message);

    }

}


// =====================================
// Search Classes
// =====================================

classSearch.addEventListener("input", () => {

    currentPage = 1;

    displayClasses();

});


// =====================================
// Department Filter
// =====================================

classDepartmentFilter.addEventListener("change", () => {

    currentPage = 1;

    displayClasses();

});


// =====================================
// Previous Page
// =====================================

prevPageButton.addEventListener("click", () => {

    if (currentPage > 1) {

        currentPage--;

        displayClasses();

    }

});


// =====================================
// Next Page
// =====================================

nextPageButton.addEventListener("click", () => {

    const totalPages = Math.ceil(

        getFilteredClasses().length /
        recordsPerPage

    );

    if (currentPage < totalPages) {

        currentPage++;

        displayClasses();

    }

});


// =====================================
// Initialize Page
// =====================================

async function initializePage() {

    if (!getToken()) return;

    try {

        await loadDepartments();

        await loadClasses();

    } catch (error) {

        classesMessage.textContent =
            error.message;

    }

}

initializePage();
