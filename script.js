"use strict";

const STORAGE_KEY = "campusItems";

const $ = (id) => document.getElementById(id);

const container = $("itemsContainer");
const searchInput = $("searchInput");
const itemForm = $("itemForm");
const formError = $("formError");
const toastEl = $("toast");
const filterButtons = document.querySelectorAll(".filters button");

let items = loadItems();
let currentFilter = "All";
let toastTimer;

function loadItems() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveItems() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
        showToast("Could not save. Browser storage may be full or disabled.");
    }
}

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
}

function formatDate(value) {
    const d = new Date(`${value}T00:00:00`);

    return isNaN(d)
        ? value
        : d.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function makeId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now() + Math.random());
}

function el(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;

    return node;
}

function updateStats() {
    $("statLost").textContent = items.filter(i => i.type === "Lost").length;
    $("statFound").textContent = items.filter(i => i.type === "Found").length;
}

function createCard(item) {
    const card = el("article", "item-card");
    card.dataset.id = item.id;

    const badge = el("span", `badge ${item.type}`, item.type);
    const title = el("h3", "", item.name);

    const rows = [
        ["Location", item.location],
        ["Date", formatDate(item.date)],
        ["Description", item.description],
        ["Contact", item.contact]
    ].map(([label, value]) => {
        const p = el("p");
        p.append(el("strong", "", `${label}: `), document.createTextNode(value));
        return p;
    });

    const deleteBtn = el("button", "delete-btn", "Delete");
    deleteBtn.type = "button";
    deleteBtn.dataset.action = "delete";

    card.append(badge, title, ...rows, deleteBtn);

    return card;
}

function displayItems() {
    const search = searchInput.value.toLowerCase().trim();

    const filtered = items.filter(item => {
        const matchesSearch = [item.name, item.location, item.description]
            .some(field => field.toLowerCase().includes(search));

        const matchesType =
            currentFilter === "All" || item.type === currentFilter;

        return matchesSearch && matchesType;
    });

    container.replaceChildren();
    updateStats();

    if (filtered.length === 0) {
        const message =
            items.length === 0
                ? "No reports yet. Be the first to report an item."
                : "No items match your search.";

        container.append(el("p", "empty", message));
        return;
    }

    container.append(...filtered.map(createCard));
}

function setFilter(type) {
    currentFilter = type;

    filterButtons.forEach(btn => {
        const active = btn.dataset.filter === type;

        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", active);
    });

    displayItems();
}

function deleteItem(id) {
    if (!confirm("Delete this report? This cannot be undone.")) return;

    items = items.filter(item => item.id !== id);

    saveItems();
    displayItems();
    showToast("Report deleted.");
}

searchInput.addEventListener("input", displayItems);

filterButtons.forEach(btn => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
});

container.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action='delete']");

    if (!button) return;

    deleteItem(button.closest(".item-card").dataset.id);
});

itemForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const item = {
        id: makeId(),
        name: $("itemName").value.trim(),
        type: $("itemType").value,
        location: $("location").value.trim(),
        date: $("date").value,
        contact: $("contact").value.trim(),
        description: $("description").value.trim()
    };

    const missing = Object.values(item).some(value => !value);

    if (missing) {
        formError.textContent = "Please fill in all fields.";
        formError.hidden = false;
        return;
    }

    if (item.date > $("date").max) {
        formError.textContent = "The date can't be in the future.";
        formError.hidden = false;
        return;
    }

    formError.hidden = true;

    items.unshift(item);
    saveItems();

    itemForm.reset();
    $("date").value = $("date").max;
    searchInput.value = "";

    setFilter("All");
    showToast("Report submitted. Thank you!");

    $("items").scrollIntoView({ behavior: "smooth" });
});

const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

$("date").max = today;
$("date").value = today;

displayItems();