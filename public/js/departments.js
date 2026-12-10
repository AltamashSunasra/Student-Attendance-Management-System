
// =====================================
// Department Management
// =====================================


// DOM Elements

const departmentForm =
    document.getElementById("addDepartmentForm");

const departmentName =
    document.getElementById("departmentName");

const departmentCode =
    document.getElementById("departmentCode");

const departmentFormTitle =
    document.getElementById("departmentFormTitle");

const departmentSubmitButton =
    document.getElementById("departmentSubmitButton");

const cancelDepartmentEdit =
    document.getElementById("cancelDepartmentEdit");

const addDepartmentMessage =
    document.getElementById("addDepartmentMessage");

const departmentMessage =
    document.getElementById("departmentMessage");

const departmentTableBody =
    document.getElementById("departmentTableBody");

const departmentSearch =
    document.getElementById("departmentSearch");

const prevPageButton =
    document.getElementById("prevPage");

const nextPageButton =
    document.getElementById("nextPage");

const pageInfo =
    document.getElementById("pageInfo");


// Global Variables

let allDepartments = [];

let editingDepartmentId = null;

let currentPage = 1;

const recordsPerPage = 10;


// =====================================
// Authentication
// =====================================

function getToken() {

    const token = sessionStorage.getItem("adminToken");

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

    if (response.status === 401 ||
        response.status === 403) {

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

    try {

        const data = await apiRequest(
            "/api/departments"
        );

        allDepartments = data.departments || [];

        displayDepartments();

    } catch (error) {

        departmentMessage.textContent =
            error.message;

        departmentMessage.style.color = "red";

    }

}


// =====================================
// Search Departments
// =====================================

function getFilteredDepartments() {

    const searchValue =
        departmentSearch.value.trim().toLowerCase();

    return allDepartments.filter(department => {

        return department.department_name
            .toLowerCase()
            .includes(searchValue)

            ||

            department.department_code
                .toLowerCase()
                .includes(searchValue);

    });

}


// =====================================
// Display Departments
// =====================================

function displayDepartments() {

    const filteredDepartments =
        getFilteredDepartments();

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredDepartments.length /
            recordsPerPage
        )

    );

    currentPage = Math.min(
        currentPage,
        totalPages
    );

    const startIndex =
        (currentPage - 1) * recordsPerPage;

    const endIndex =
        startIndex + recordsPerPage;

    const pageDepartments =
        filteredDepartments.slice(
            startIndex,
            endIndex
        );

    departmentTableBody.innerHTML = "";

    departmentMessage.style.color = "#263445";

    departmentMessage.textContent =
        `Showing ${filteredDepartments.length} of ${allDepartments.length} departments`;


    if (pageDepartments.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 3;

        cell.textContent = "No departments found";

        cell.style.textAlign = "center";

        row.appendChild(cell);

        departmentTableBody.appendChild(row);

    }


    pageDepartments.forEach(department => {

        const row = document.createElement("tr");


        // Department Name

        const nameCell =
            document.createElement("td");

        nameCell.textContent =
            department.department_name;


        // Department Code

        const codeCell =
            document.createElement("td");

        codeCell.textContent =
            department.department_code;


        // Action Buttons

        const actionCell =
            document.createElement("td");


        // Edit Button

        const editButton =
            document.createElement("button");

        editButton.type = "button";

        editButton.textContent = "Edit";

        editButton.className = "edit-button";

        editButton.addEventListener("click", () => {

            editDepartment(department);

        });


        // Delete Button

        const deleteButton =
            document.createElement("button");

        deleteButton.type = "button";

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {

            deleteDepartment(department);

        });


        actionCell.appendChild(editButton);

        actionCell.appendChild(deleteButton);

        row.appendChild(nameCell);

        row.appendChild(codeCell);

        row.appendChild(actionCell);

        departmentTableBody.appendChild(row);

    });


    // Pagination

    pageInfo.textContent =
        `Page ${currentPage} of ${totalPages}`;

    prevPageButton.disabled =
        currentPage === 1;

    nextPageButton.disabled =
        currentPage >= totalPages;

}


// =====================================
// Form Message
// =====================================

function showFormMessage(message, isError = false) {

    addDepartmentMessage.textContent = message;

    addDepartmentMessage.style.color =
        isError ? "red" : "green";

}


// =====================================
// Add / Update Department
// =====================================

departmentForm.addEventListener("submit", async event => {

    event.preventDefault();

    const name = departmentName.value.trim();

    const code =
        departmentCode.value.trim().toUpperCase();

    if (!name || !code) {

        showFormMessage(
            "Department name and code are required",
            true
        );

        return;

    }

    if (name.length > 100 || code.length > 20) {

        showFormMessage(
            "Department name or code is too long",
            true
        );

        return;

    }

    const payload = {

        department_name: name,

        department_code: code

    };

    const isEditing =
        editingDepartmentId !== null;

    const url = isEditing

        ? `/api/departments/${editingDepartmentId}`

        : "/api/departments";

    departmentSubmitButton.disabled = true;

    cancelDepartmentEdit.disabled = true;

    departmentName.disabled = true;

    departmentCode.disabled = true;

    try {

        const data = await apiRequest(url, {

            method: isEditing ? "PUT" : "POST",

            body: JSON.stringify(payload)

        });

        resetDepartmentForm();

        showFormMessage(data.message);

        departmentSearch.value = "";

        currentPage = 1;

        await loadDepartments();

    } catch (error) {

        showFormMessage(error.message, true);

    } finally {

        departmentSubmitButton.disabled = false;

        cancelDepartmentEdit.disabled = false;

        departmentName.disabled = false;

        departmentCode.disabled = false;

    }

});


// =====================================
// Edit Department
// =====================================

function editDepartment(department) {

    if (departmentSubmitButton.disabled) {

        return;

    }

    editingDepartmentId = department.id;

    departmentName.value =
        department.department_name;

    departmentCode.value =
        department.department_code;

    departmentFormTitle.textContent =
        "Edit Department";

    departmentSubmitButton.textContent =
        "Update Department";

    cancelDepartmentEdit.hidden = false;

    addDepartmentMessage.textContent = "";

    departmentForm.scrollIntoView({

        behavior: "smooth",

        block: "center"

    });

    departmentName.focus({
        preventScroll: true
    });

}


// =====================================
// Reset Department Form
// =====================================

function resetDepartmentForm() {

    editingDepartmentId = null;

    departmentForm.reset();

    departmentFormTitle.textContent =
        "Add New Department";

    departmentSubmitButton.textContent =
        "Add Department";

    cancelDepartmentEdit.hidden = true;

    addDepartmentMessage.textContent = "";

}


// =====================================
// Cancel Edit
// =====================================

cancelDepartmentEdit.addEventListener("click", () => {

    resetDepartmentForm();

});


// =====================================
// Delete Department
// =====================================

async function deleteDepartment(department) {

    if (departmentSubmitButton.disabled) {

        return;

    }

    const confirmed = confirm(

        `Are you sure you want to delete "${department.department_name}"?`

    );

    if (!confirmed) {

        return;

    }

    try {

        const data = await apiRequest(

            `/api/departments/${department.id}`,

            {

                method: "DELETE"

            }

        );

        if (editingDepartmentId === department.id) {

            resetDepartmentForm();

        }

        alert(data.message);

        await loadDepartments();

    } catch (error) {

        alert(error.message);

    }

}


// =====================================
// Uppercase Department Code
// =====================================

departmentCode.addEventListener("input", () => {

    departmentCode.value =
        departmentCode.value.toUpperCase();

});


// =====================================
// Search Event
// =====================================

departmentSearch.addEventListener("input", () => {

    currentPage = 1;

    displayDepartments();

});


// =====================================
// Previous Page
// =====================================

prevPageButton.addEventListener("click", () => {

    if (currentPage > 1) {

        currentPage--;

        displayDepartments();

    }

});


// =====================================
// Next Page
// =====================================

nextPageButton.addEventListener("click", () => {

    const totalPages = Math.ceil(

        getFilteredDepartments().length /
        recordsPerPage

    );

    if (currentPage < totalPages) {

        currentPage++;

        displayDepartments();

    }

});


// =====================================
// Initialize Page
// =====================================

if (getToken()) {

    loadDepartments();

}
