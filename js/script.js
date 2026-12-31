// storage functions

function loadJSON(key, fallback) {
    try {
        const savedData = localStorage.getItem(key);

        if (savedData === null) {
            return fallback;
        }

        return JSON.parse(savedData);

    } catch (error) {
        return fallback;
    }
}

function saveJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;

    } catch (error) {
        console.log("Could not save data.");
        return false;
    }
}

function loadText(key, fallback) {
    try {
        const savedData = localStorage.getItem(key);

        return savedData === null ? fallback : savedData;

    } catch (error) {
        return fallback;
    }
}

function saveText(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;

    } catch (error) {
        console.log("Could not save data.");
        return false;
    }
}


// theme

const themeButton = document.getElementById("themeButton");

const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");

let savedTheme = loadText("student-dashboard:theme", null);

if (savedTheme !== "light" && savedTheme !== "dark") {
    savedTheme = null;
}

let currentTheme = savedTheme || (
    themeMedia.matches ? "dark" : "light"
);

function updateTheme() {
    const isDark = currentTheme === "dark";

    document.body.classList.toggle("dark", isDark);

    themeButton.textContent = isDark ?
        "Switch to light" :
        "Switch to dark";

    themeButton.setAttribute("aria-pressed", String(isDark));
}

updateTheme();

themeButton.addEventListener("click", function() {
    currentTheme = currentTheme === "dark" ? "light" : "dark";

    savedTheme = currentTheme;

    saveText("student-dashboard:theme", currentTheme);

    updateTheme();
});


// follow device theme when no preference is saved

themeMedia.addEventListener("change", function(event) {
    if (savedTheme !== null) {
        return;
    }

    currentTheme = event.matches ? "dark" : "light";

    updateTheme();
});


// student name

const nameForm = document.getElementById("nameForm");
const nameInput = document.getElementById("nameInput");
const greeting = document.getElementById("greeting");
const forgetButton = document.getElementById("forgetButton");

function showGreeting() {
    const savedName = loadText("student-dashboard:name", "").trim();

    if (savedName !== "") {
        greeting.textContent = `
Welcome back, $ { savedName }!`;
        nameInput.value = savedName;
    } else {
        greeting.textContent = "Welcome, student!";
        nameInput.value = "";
    }
}

showGreeting();

nameForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = nameInput.value.trim();

    if (name === "") {
        nameInput.focus();
        return;
    }

    if (saveText("student-dashboard:name", name)) {
        showGreeting();
    }
});


// tasks

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const emptyMessage = document.getElementById("emptyMessage");
const searchInput = document.getElementById("searchInput");

const filterButtons = document.querySelectorAll(".filter-button");

const tasksStorageKey = "student-dashboard:tasks";

let tasks = loadJSON(tasksStorageKey, []);


// check saved tasks

if (!Array.isArray(tasks)) {
    tasks = [];
}


// keep valid tasks only

tasks = tasks
    .filter(function(task) {
        return (
            task &&
            typeof task.text === "string" &&
            typeof task.done === "boolean" &&
            task.id !== undefined &&
            task.id !== null
        );
    })
    .map(function(task) {
        return {
            id: String(task.id),
            text: task.text,
            done: task.done
        };
    });

saveJSON(tasksStorageKey, tasks);


// create task id

function createTaskId() {
    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {
        return crypto.randomUUID();
    }

    return Date.now().toString() + Math.random().toString(16).slice(2);
}


// save tasks

function saveTasks() {
    saveJSON(tasksStorageKey, tasks);
}


// url filter

const allowedFilters = ["all", "pending", "done"];

const urlParams = new URLSearchParams(window.location.search);

let currentFilter = urlParams.get("filter") || "all";

if (!allowedFilters.includes(currentFilter)) {
    currentFilter = "all";
}

function updateURLFilter() {
    const params = new URLSearchParams(window.location.search);

    if (currentFilter === "all") {
        params.delete("filter");
    } else {
        params.set("filter", currentFilter);
    }

    const queryString = params.toString();

    const newURL = queryString ?
        `
$ { window.location.pathname } ? $ { queryString }
$ { window.location.hash }
` :
        `
$ { window.location.pathname }
$ { window.location.hash }
`;

    history.replaceState(null, "", newURL);
}


// render tasks

function renderTasks() {
    taskList.replaceChildren();

    const searchText = searchInput.value.trim().toLowerCase();

    const visibleTasks = tasks.filter(function(task) {
        const matchesFilter =
            currentFilter === "all" ||
            (currentFilter === "pending" && !task.done) ||
            (currentFilter === "done" && task.done);

        const matchesSearch = task.text
            .toLowerCase()
            .includes(searchText);

        return matchesFilter && matchesSearch;
    });

    visibleTasks.forEach(function(task) {
        const listItem = document.createElement("li");
        listItem.className = "task-item";

        const taskContent = document.createElement("div");
        taskContent.className = "task-content";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.done;
        checkbox.setAttribute("aria-label", `
Mark $ { task.text }
as done `);

        checkbox.addEventListener("change", function() {
            tasks = tasks.map(function(item) {
                if (item.id === task.id) {
                    return {
                        id: item.id,
                        text: item.text,
                        done: checkbox.checked
                    };
                }

                return item;
            });

            saveTasks();
            renderTasks();
        });

        const taskText = document.createElement("span");
        taskText.className = "task-text";
        taskText.textContent = task.text;

        if (task.done) {
            taskText.classList.add("completed");
        }

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute("aria-label", `
Delete $ { task.text }
`);

        deleteButton.addEventListener("click", function() {
            tasks = tasks.filter(function(item) {
                return item.id !== task.id;
            });

            saveTasks();
            renderTasks();
        });

        taskContent.append(checkbox, taskText);
        listItem.append(taskContent, deleteButton);
        taskList.appendChild(listItem);
    });

    if (visibleTasks.length === 0) {
        emptyMessage.hidden = false;

        emptyMessage.textContent = tasks.length === 0 ?
            "No tasks yet." :
            "No tasks in this view.";
    } else {
        emptyMessage.hidden = true;
    }

    updateFilterButtons();
}


// update filter buttons

function updateFilterButtons() {
    filterButtons.forEach(function(button) {
        const isActive = button.dataset.filter === currentFilter;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
}


// add task

taskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const taskText = taskInput.value.trim();

    if (taskText === "") {
        taskInput.focus();
        return;
    }

    const newTask = {
        id: createTaskId(),
        text: taskText,
        done: false
    };

    tasks = [...tasks, newTask];

    saveTasks();

    taskInput.value = "";

    currentFilter = "all";
    searchInput.value = "";

    updateURLFilter();
    renderTasks();

    taskInput.focus();
});


// change filter

filterButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        currentFilter = button.dataset.filter;

        updateURLFilter();
        renderTasks();
    });
});


// search with debounce

let searchTimer = null;

searchInput.addEventListener("input", function() {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(function() {
        renderTasks();
    }, 300);
});

updateURLFilter();
renderTasks();


// clock

const clock = document.getElementById("clock");

function updateClock() {
    const now = new Date();

    clock.textContent = now.toLocaleTimeString();
}

updateClock();

const clockTimer = setInterval(updateClock, 1000);


// online and offline status

const offlineMessage = document.getElementById("offlineMessage");

function updateConnectionStatus() {
    offlineMessage.hidden = navigator.onLine;
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);

updateConnectionStatus();


// copy page link

const copyLinkButton = document.getElementById("copyLinkButton");

copyLinkButton.addEventListener("click", async function() {
    const originalText = "Copy page link";

    try {
        await navigator.clipboard.writeText(window.location.href);
        copyLinkButton.textContent = "Link copied!";
    } catch (error) {
        copyLinkButton.textContent = "Copy unavailable";
    }

    setTimeout(function() {
        copyLinkButton.textContent = originalText;
    }, 2000);
});


// views in this tab

const viewsCount = document.getElementById("viewsCount");

let views = 0;

try {
    views = Number(sessionStorage.getItem("student-dashboard:views")) || 0;

    views++;

    sessionStorage.setItem("student-dashboard:views", views);

} catch (error) {
    views = 1;
}

viewsCount.textContent = `
Views in this tab: $ { views }
`;


// forget all student data

forgetButton.addEventListener("click", function() {
    const answer = confirm("Are you sure you want to forget all your data?");

    if (!answer) {
        return;
    }

    try {
        localStorage.removeItem("student-dashboard:name");
        localStorage.removeItem("student-dashboard:tasks");
        localStorage.removeItem("student-dashboard:theme");
        sessionStorage.removeItem("student-dashboard:views");

    } catch (error) {
        console.log("Could not remove saved data.");
    }

    tasks = [];
    savedTheme = null;
    currentTheme = themeMedia.matches ? "dark" : "light";
    currentFilter = "all";

    searchInput.value = "";
    taskInput.value = "";

    views = 1;
    viewsCount.textContent = "Views in this tab: 1";

    updateTheme();
    showGreeting();
    updateURLFilter();
    renderTasks();
});