// Subject Management

const $ = (id) => document.getElementById(id);


// Subject Form Elements

const addSubjectForm = $("addSubjectForm");
const subjectFormTitle = $("subjectFormTitle");
const subjectName = $("subjectName");
const subjectCode = $("subjectCode");
const subjectSubmitButton = $("subjectSubmitButton");
const cancelSubjectEdit = $("cancelSubjectEdit");
const addSubjectMessage = $("addSubjectMessage");


// Mapping Form Elements

const assignSubjectForm = $("assignSubjectForm");
const mappingDepartment = $("mappingDepartment");
const mappingClass = $("mappingClass");
const mappingSubject = $("mappingSubject");
const mappingSubmitButton = $("mappingSubmitButton");
const addMappingMessage = $("addMappingMessage");


// Subject Records Elements

const subjectsTableBody = $("subjectsTableBody");
const subjectsMessage = $("subjectsMessage");
const subjectSearch = $("subjectSearch");

const subjectDepartmentFilter = $("subjectDepartmentFilter");
const subjectClassFilter = $("subjectClassFilter");
const subjectMappingFilter = $("subjectMappingFilter");

const prevPageButton = $("prevPage");
const nextPageButton = $("nextPage");
const pageInfo = $("pageInfo");


// Mapping Records Elements

const mappingsTableBody = $("mappingsTableBody");
const mappingsMessage = $("mappingsMessage");
const mappingSearch = $("mappingSearch");

const mappingDepartmentFilter = $("mappingDepartmentFilter");
const mappingClassFilter = $("mappingClassFilter");

const mappingPrevPage = $("mappingPrevPage");
const mappingNextPage = $("mappingNextPage");
const mappingPageInfo = $("mappingPageInfo");


// Application State

let allSubjects = [];
let allDepartments = [];
let allClasses = [];
let allMappings = [];

let currentPage = 1;
let currentMappingPage = 1;

const recordsPerPage = 10;

let editingSubjectId = null;
let isBusy = false;
let dataReady = false;

const naturalSort = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base"
});


// Get Admin Token

function getToken() {

    const token = sessionStorage.getItem("adminToken");

    if (!token) {

        window.location.href = "/login.html";

        throw new Error("Please login as Admin.");
    }

    return token;
}


// Common API Request

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
            ...options.headers
        }

    });

    if (
        response.status === 401 ||
        response.status === 403
    ) {

        sessionStorage.removeItem("adminToken");

        window.location.href = "/login.html";

        throw new Error("Unauthorized access.");
    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.message || "Request failed."
        );
    }

    return data;
}


// Show Message

function showMessage(element, message, success = false) {

    element.textContent = message;

    element.style.color = success
        ? "green"
        : "red";
}


// Clear Message

function clearMessage(element) {

    element.textContent = "";
    element.style.color = "";
}


// Format Class Name

function formatClass(record) {

    const section = record.section
        ? ` - ${record.section}`
        : "";

    const year = record.academic_year
        ? ` (${record.academic_year})`
        : "";

    return `${record.class_name}${section}${year}`;
}


// Populate Dropdown

function populateSelect(
    select,
    records,
    placeholder,
    getLabel,
    selectedValue = ""
) {

    select.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = placeholder;

    select.appendChild(defaultOption);

    records.forEach(record => {

        const option = document.createElement("option");

        option.value = String(record.id);
        option.textContent = getLabel(record);

        select.appendChild(option);
    });

    select.value = String(selectedValue);

    if (select.selectedIndex === -1) {

        select.value = "";
    }
}


// Update Button States

function updateButtonStates() {

    subjectSubmitButton.disabled =
        isBusy || !dataReady;

    cancelSubjectEdit.disabled = isBusy;

    mappingSubmitButton.disabled =
        isBusy ||
        !dataReady ||
        !mappingDepartment.value ||
        !mappingClass.value ||
        !mappingSubject.value;
}


// Set Busy State

function setBusy(value) {

    isBusy = value;

    updateButtonStates();
}


// Load Departments and Classes

async function loadDropdownData() {

    const [departmentsData, classesData] =
        await Promise.all([

            apiRequest("/api/departments"),

            apiRequest("/api/classes")

        ]);

    allDepartments = departmentsData.departments || [];

    allClasses = classesData.classes || [];

    allDepartments.sort((a, b) =>
        naturalSort.compare(
            a.department_name,
            b.department_name
        )
    );

    const departmentLabel = record =>
        `${record.department_name} (${record.department_code})`;


    populateSelect(
        mappingDepartment,
        allDepartments,
        "Select Department",
        departmentLabel
    );


    populateSelect(
        subjectDepartmentFilter,
        allDepartments,
        "All Departments",
        departmentLabel
    );


    populateSelect(
        mappingDepartmentFilter,
        allDepartments,
        "Select Department",
        departmentLabel
    );
}


// Get Classes by Department

function getDepartmentClasses(departmentId) {

    return allClasses.filter(record =>

        String(record.department_id) ===
        String(departmentId)

    );
}


// Update Class Dropdown

function updateClassDropdown(
    departmentSelect,
    classSelect,
    placeholder,
    preserveSelection = false
) {

    const departmentId = departmentSelect.value;

    const previousValue = preserveSelection
        ? classSelect.value
        : "";

    const classes = departmentId

        ? getDepartmentClasses(departmentId)

        : [];

    populateSelect(
        classSelect,
        classes,
        departmentId && classes.length === 0
            ? "No classes available"
            : placeholder,
        formatClass,
        previousValue
    );

    classSelect.disabled =
        !departmentId || classes.length === 0;
}


// Update Mapping Subject Dropdown

function updateMappingSubjectDropdown(
    preserveSelection = false
) {

    const classId = mappingClass.value;

    const previousValue = preserveSelection
        ? mappingSubject.value
        : "";

    const mappedSubjectIds = new Set(

        allMappings

            .filter(record =>
                String(record.class_id) === classId
            )

            .map(record =>
                String(record.subject_id)
            )

    );

    const availableSubjects = classId

        ? allSubjects.filter(record =>
            !mappedSubjectIds.has(String(record.id))
        )

        : [];

    availableSubjects.sort((a, b) =>
        naturalSort.compare(
            a.subject_code,
            b.subject_code
        )
    );

    populateSelect(

        mappingSubject,

        availableSubjects,

        classId && availableSubjects.length === 0
            ? "No unmapped subjects available"
            : "Select Subject",

        record =>
            `${record.subject_code} - ${record.subject_name}`,

        previousValue

    );

    mappingSubject.disabled =
        !classId || availableSubjects.length === 0;

    updateButtonStates();
}


// Load Subjects and Mappings

async function loadSubjectData() {

    try {

        const [subjectsData, mappingsData] =
            await Promise.all([

                apiRequest("/api/subjects"),

                apiRequest("/api/class-subjects")

            ]);

        allSubjects = subjectsData.subjects || [];

        allMappings = mappingsData.classSubjects || [];

        dataReady = true;

        updateMappingSubjectDropdown(true);

        displaySubjects();

        displayMappings();

        updateButtonStates();

        return true;

    } catch (error) {

        dataReady = false;

        allSubjects = [];
        allMappings = [];

        displaySubjects();
        displayMappings();

        mappingSubject.disabled = true;

        showMessage(subjectsMessage, error.message);

        showMessage(mappingsMessage, error.message);

        updateButtonStates();

        return false;
    }
}


// Get Mappings for a Subject

function getSubjectMappings(subjectId) {

    return allMappings.filter(record =>

        String(record.subject_id) ===
        String(subjectId)

    );
}


// Get Filtered Subjects

function getFilteredSubjects() {

    const search =
        subjectSearch.value.trim().toLowerCase();

    const departmentId =
        subjectDepartmentFilter.value;

    const classId =
        subjectClassFilter.value;

    const mappingStatus =
        subjectMappingFilter.value;

    return allSubjects.filter(record => {

        const mappings = getSubjectMappings(record.id);


        // Search Filter

        const matchesSearch = [

            record.subject_name,

            record.subject_code

        ].some(value =>

            String(value ?? "")
                .toLowerCase()
                .includes(search)

        );


        // Mapping Status Filter

        if (
            mappingStatus === "mapped" &&
            mappings.length === 0
        ) {
            return false;
        }

        if (
            mappingStatus === "unmapped" &&
            mappings.length > 0
        ) {
            return false;
        }


        // Department and Class Filters

        const matchesLocation =
            (!departmentId && !classId) ||

            mappings.some(mapping =>

                (
                    !departmentId ||

                    String(mapping.department_id) ===
                    departmentId
                )

                &&

                (
                    !classId ||

                    String(mapping.class_id) === classId
                )

            );

        return matchesSearch && matchesLocation;

    }).sort((a, b) =>

        naturalSort.compare(
            a.subject_code,
            b.subject_code
        )

    );
}


// Add Table Cell

function appendCell(row, value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "-";

    row.appendChild(cell);

    return cell;
}


// Create Action Button

function createActionButton(
    text,
    className,
    handler
) {

    const button = document.createElement("button");

    button.type = "button";

    button.textContent = text;

    button.className = className;

    button.addEventListener("click", handler);

    return button;
}


// Display Empty Table Row

function displayEmptyRow(
    tableBody,
    columnCount,
    message
) {

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = columnCount;

    cell.textContent = message;

    cell.style.textAlign = "center";

    row.appendChild(cell);

    tableBody.appendChild(row);
}


// Display Subject Records

function displaySubjects() {

    const filteredSubjects = getFilteredSubjects();

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredSubjects.length / recordsPerPage
        )

    );

    currentPage = Math.max(
        1,
        Math.min(currentPage, totalPages)
    );

    const start =
        (currentPage - 1) * recordsPerPage;

    const pageRecords = filteredSubjects.slice(

        start,

        start + recordsPerPage

    );

    pageInfo.textContent =
        `Page ${currentPage} of ${totalPages}`;

    prevPageButton.disabled = currentPage === 1;

    nextPageButton.disabled =
        currentPage === totalPages;

    subjectsTableBody.replaceChildren();

    subjectsMessage.style.color = "";


    if (filteredSubjects.length === 0) {

        subjectsMessage.textContent =
            "No subjects found.";

        displayEmptyRow(
            subjectsTableBody,
            4,
            "No subjects available."
        );

        return;
    }


    subjectsMessage.textContent =

        `Showing ${start + 1}-${start + pageRecords.length} ` +

        `of ${filteredSubjects.length} subjects`;


    pageRecords.forEach(record => {

        const row = document.createElement("tr");

        const mappings = getSubjectMappings(record.id);

        const departments = [

            ...new Set(

                mappings.map(mapping =>
                    mapping.department_code
                ).filter(Boolean)

            )

        ].sort(naturalSort.compare);


        appendCell(row, record.subject_code);

        appendCell(row, record.subject_name);

        appendCell(

            row,

            departments.length > 0

                ? departments.join(", ")

                : "Unmapped"

        );


        // Actions Column

        const actionsCell = document.createElement("td");


        const editButton = createActionButton(

            "Edit",

            "edit-button",

            () => editSubject(record)

        );


        const deleteButton = createActionButton(

            "Delete",

            "delete-button",

            () => deleteSubject(record)

        );


        actionsCell.append(
            editButton,
            deleteButton
        );

        row.appendChild(actionsCell);

        subjectsTableBody.appendChild(row);
    });
}


// Get Filtered Mapping Records

function getFilteredMappings() {

    const departmentId =
        mappingDepartmentFilter.value;

    const classId =
        mappingClassFilter.value;

    const search =
        mappingSearch.value.trim().toLowerCase();


    // Require Department and Class Selection

    if (!departmentId || !classId) {

        return [];
    }


    return allMappings.filter(record => {

        const matchesDepartment =

            String(record.department_id) ===
            departmentId;

        const matchesClass =

            String(record.class_id) === classId;

        const matchesSearch = [

            record.department_name,

            record.department_code,

            record.class_name,

            record.section,

            record.academic_year,

            record.subject_name,

            record.subject_code

        ].some(value =>

            String(value ?? "")
                .toLowerCase()
                .includes(search)

        );

        return (

            matchesDepartment &&

            matchesClass &&

            matchesSearch

        );

    }).sort((a, b) =>

        naturalSort.compare(
            a.subject_code,
            b.subject_code
        )

    );
}


// Display Mapping Records

function displayMappings() {

    const filteredMappings = getFilteredMappings();

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredMappings.length / recordsPerPage
        )

    );

    currentMappingPage = Math.max(

        1,

        Math.min(currentMappingPage, totalPages)

    );

    const start =

        (currentMappingPage - 1) * recordsPerPage;

    const pageRecords = filteredMappings.slice(

        start,

        start + recordsPerPage

    );

    mappingPageInfo.textContent =

        `Page ${currentMappingPage} of ${totalPages}`;

    mappingPrevPage.disabled =
        currentMappingPage === 1;

    mappingNextPage.disabled =
        currentMappingPage === totalPages;

    mappingsTableBody.replaceChildren();

    mappingsMessage.style.color = "";


    if (
        !mappingDepartmentFilter.value ||
        !mappingClassFilter.value
    ) {

        mappingsMessage.textContent =

            "Select a department and class to view subjects.";

        displayEmptyRow(

            mappingsTableBody,

            6,

            "Please select department and class."

        );

        return;
    }


    if (filteredMappings.length === 0) {

        mappingsMessage.textContent =
            "No class-subject mappings found.";

        displayEmptyRow(

            mappingsTableBody,

            6,

            "No mappings available."

        );

        return;
    }


    mappingsMessage.textContent =

        `Showing ${start + 1}-${start + pageRecords.length} ` +

        `of ${filteredMappings.length} mappings`;


    pageRecords.forEach(record => {

        const row = document.createElement("tr");

        appendCell(row, record.department_code);

        appendCell(row, formatClass(record));

        appendCell(row, record.subject_code);

        appendCell(row, record.subject_name);

        appendCell(
            row,
            record.assigned_teachers ?? 0
        );


        // Remove Mapping Button

        const actionsCell = document.createElement("td");

        const removeButton = createActionButton(

            "Remove",

            "delete-button",

            () => deleteMapping(record)

        );

        actionsCell.appendChild(removeButton);

        row.appendChild(actionsCell);

        mappingsTableBody.appendChild(row);
    });
}


// Reset Subject Form

function resetSubjectForm() {

    editingSubjectId = null;

    addSubjectForm.reset();

    subjectFormTitle.textContent =
        "Add New Subject";

    subjectSubmitButton.textContent =
        "Add Subject";

    cancelSubjectEdit.hidden = true;

    clearMessage(addSubjectMessage);

    updateButtonStates();
}


// Edit Subject

function editSubject(record) {

    if (isBusy || !dataReady) return;

    editingSubjectId = record.id;

    subjectName.value = record.subject_name;

    subjectCode.value = record.subject_code;

    subjectFormTitle.textContent =
        "Edit Subject";

    subjectSubmitButton.textContent =
        "Update Subject";

    cancelSubjectEdit.hidden = false;

    clearMessage(addSubjectMessage);

    addSubjectForm.scrollIntoView({

        behavior: "smooth",

        block: "center"

    });

    subjectName.focus({
        preventScroll: true
    });
}


// Add or Update Subject

addSubjectForm.addEventListener(

    "submit",

    async (event) => {

        event.preventDefault();

        if (isBusy || !dataReady) return;

        clearMessage(addSubjectMessage);

        const name = subjectName.value.trim();

        const code = subjectCode.value
            .trim()
            .toUpperCase();


        if (!name || !code) {

            showMessage(

                addSubjectMessage,

                "Subject name and code are required."

            );

            return;
        }


        if (name.length > 100 || code.length > 30) {

            showMessage(

                addSubjectMessage,

                "Subject name or code is too long."

            );

            return;
        }


        const isEditing = editingSubjectId !== null;

        const url = isEditing

            ? `/api/subjects/${editingSubjectId}`

            : "/api/subjects";


        setBusy(true);

        try {

            const data = await apiRequest(url, {

                method: isEditing ? "PUT" : "POST",

                body: JSON.stringify({

                    subject_name: name,

                    subject_code: code

                })

            });


            resetSubjectForm();


            // Reset Subject Filters

            subjectSearch.value = "";

            subjectDepartmentFilter.value = "";

            subjectMappingFilter.value = "";


            updateClassDropdown(

                subjectDepartmentFilter,

                subjectClassFilter,

                "All Classes"

            );

            currentPage = 1;


            const refreshed = await loadSubjectData();

            showMessage(

                addSubjectMessage,

                refreshed

                    ? data.message

                    : `${data.message}. Please refresh the page to reload records.`,

                refreshed

            );

        } catch (error) {

            showMessage(

                addSubjectMessage,

                error.message

            );

        } finally {

            setBusy(false);
        }
    }
);


// Cancel Subject Editing

cancelSubjectEdit.addEventListener(

    "click",

    () => {

        if (!isBusy) {

            resetSubjectForm();
        }
    }
);


// Delete Subject

async function deleteSubject(record) {

    if (isBusy || !dataReady) return;

    const confirmed = confirm(

        `Are you sure you want to delete ` +

        `${record.subject_name} (${record.subject_code})?`

    );

    if (!confirmed) return;

    setBusy(true);

    try {

        const data = await apiRequest(

            `/api/subjects/${record.id}`,

            {
                method: "DELETE"
            }

        );


        if (

            String(editingSubjectId) ===

            String(record.id)

        ) {

            resetSubjectForm();
        }


        const refreshed = await loadSubjectData();

        alert(

            refreshed

                ? data.message

                : `${data.message}. Please refresh the page.`

        );

    } catch (error) {

        alert(error.message);

    } finally {

        setBusy(false);
    }
}


// Assign Subject to Class

assignSubjectForm.addEventListener(

    "submit",

    async (event) => {

        event.preventDefault();

        if (isBusy || !dataReady) return;

        clearMessage(addMappingMessage);

        const departmentId = mappingDepartment.value;

        const classId = mappingClass.value;

        const subjectId = mappingSubject.value;


        if (!departmentId || !classId || !subjectId) {

            showMessage(

                addMappingMessage,

                "Please select department, class and subject."

            );

            return;
        }


        // Validate Selected Class

        const validClass = allClasses.some(record =>

            String(record.id) === classId &&

            String(record.department_id) === departmentId

        );


        if (!validClass) {

            showMessage(

                addMappingMessage,

                "Selected class does not belong to this department."

            );

            return;
        }


        // Validate Selected Subject

        const validSubject = allSubjects.some(record =>

            String(record.id) === subjectId

        );


        if (!validSubject) {

            showMessage(

                addMappingMessage,

                "Invalid subject selection."

            );

            return;
        }


        // Check Duplicate Mapping

        const duplicate = allMappings.some(record =>

            String(record.class_id) === classId &&

            String(record.subject_id) === subjectId

        );


        if (duplicate) {

            showMessage(

                addMappingMessage,

                "This subject is already mapped to the selected class."

            );

            return;
        }


        setBusy(true);

        try {

            const data = await apiRequest(

                "/api/class-subjects",

                {

                    method: "POST",

                    body: JSON.stringify({

                        class_id: classId,

                        subject_id: subjectId

                    })

                }

            );


            // Automatically Show Selected Class Records

            mappingDepartmentFilter.value =
                departmentId;


            updateClassDropdown(

                mappingDepartmentFilter,

                mappingClassFilter,

                "Select Class"

            );


            mappingClassFilter.value = classId;

            mappingSearch.value = "";

            currentMappingPage = 1;

            mappingSubject.value = "";


            const refreshed = await loadSubjectData();

            showMessage(

                addMappingMessage,

                refreshed

                    ? data.message

                    : `${data.message}. Please refresh the page.`,

                refreshed

            );

        } catch (error) {

            showMessage(

                addMappingMessage,

                error.message

            );

        } finally {

            setBusy(false);
        }
    }
);


// Remove Subject Mapping

async function deleteMapping(record) {

    if (isBusy || !dataReady) return;


    // Prevent Removal of Assigned Subjects

    if (Number(record.assigned_teachers) > 0) {

        alert(

            "Cannot remove this subject from class " +

            "because teacher assignments are linked to it."

        );

        return;
    }


    const confirmed = confirm(

        `Remove ${record.subject_name} ` +

        `(${record.subject_code}) from ` +

        `${formatClass(record)}?\n\n` +

        "The original subject will not be deleted."

    );

    if (!confirmed) return;


    setBusy(true);

    try {

        const data = await apiRequest(

            `/api/class-subjects/${record.id}`,

            {
                method: "DELETE"
            }

        );

        const refreshed = await loadSubjectData();

        alert(

            refreshed

                ? data.message

                : `${data.message}. Please refresh the page.`

        );

    } catch (error) {

        alert(error.message);

    } finally {

        setBusy(false);
    }
}


// Mapping Department Change

mappingDepartment.addEventListener(

    "change",

    () => {

        updateClassDropdown(

            mappingDepartment,

            mappingClass,

            "Select Class"

        );

        updateMappingSubjectDropdown();

        clearMessage(addMappingMessage);
    }
);


// Mapping Class Change

mappingClass.addEventListener(

    "change",

    () => {

        updateMappingSubjectDropdown();

        clearMessage(addMappingMessage);
    }
);


// Mapping Subject Change

mappingSubject.addEventListener(

    "change",

    () => {

        updateButtonStates();

        clearMessage(addMappingMessage);
    }
);


// Subject Department Filter

subjectDepartmentFilter.addEventListener(

    "change",

    () => {

        updateClassDropdown(

            subjectDepartmentFilter,

            subjectClassFilter,

            "All Classes"

        );

        currentPage = 1;

        displaySubjects();
    }
);


// Subject Class Filter

subjectClassFilter.addEventListener(

    "change",

    () => {

        currentPage = 1;

        displaySubjects();
    }
);


// Subject Mapping Status Filter

subjectMappingFilter.addEventListener(

    "change",

    () => {

        // Unmapped Subjects Have No Department or Class

        if (subjectMappingFilter.value === "unmapped") {

            subjectDepartmentFilter.value = "";

            updateClassDropdown(

                subjectDepartmentFilter,

                subjectClassFilter,

                "All Classes"

            );
        }

        currentPage = 1;

        displaySubjects();
    }
);


// Subject Search

subjectSearch.addEventListener(

    "input",

    () => {

        currentPage = 1;

        displaySubjects();
    }
);


// Subject Previous Page

prevPageButton.addEventListener(

    "click",

    () => {

        if (currentPage > 1) {

            currentPage--;

            displaySubjects();
        }
    }
);


// Subject Next Page

nextPageButton.addEventListener(

    "click",

    () => {

        if (!nextPageButton.disabled) {

            currentPage++;

            displaySubjects();
        }
    }
);


// Mapping Department Filter

mappingDepartmentFilter.addEventListener(

    "change",

    () => {

        updateClassDropdown(

            mappingDepartmentFilter,

            mappingClassFilter,

            "Select Class"

        );

        currentMappingPage = 1;

        displayMappings();
    }
);


// Mapping Class Filter

mappingClassFilter.addEventListener(

    "change",

    () => {

        currentMappingPage = 1;

        displayMappings();
    }
);


// Mapping Search

mappingSearch.addEventListener(

    "input",

    () => {

        currentMappingPage = 1;

        displayMappings();
    }
);


// Mapping Previous Page

mappingPrevPage.addEventListener(

    "click",

    () => {

        if (currentMappingPage > 1) {

            currentMappingPage--;

            displayMappings();
        }
    }
);


// Mapping Next Page

mappingNextPage.addEventListener(

    "click",

    () => {

        if (!mappingNextPage.disabled) {

            currentMappingPage++;

            displayMappings();
        }
    }
);


// Initialize Subject Management

async function initialize() {

    setBusy(true);

    try {

        getToken();

        await loadDropdownData();


        updateClassDropdown(

            mappingDepartment,

            mappingClass,

            "Select Class"

        );


        updateClassDropdown(

            subjectDepartmentFilter,

            subjectClassFilter,

            "All Classes"

        );


        updateClassDropdown(

            mappingDepartmentFilter,

            mappingClassFilter,

            "Select Class"

        );


        resetSubjectForm();

        await loadSubjectData();

    } catch (error) {

        dataReady = false;

        showMessage(

            subjectsMessage,

            error.message

        );

        showMessage(

            mappingsMessage,

            error.message

        );

    } finally {

        setBusy(false);
    }
}


initialize();