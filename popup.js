const tabList = document.getElementById("tabList");
const tabCount = document.getElementById("tabCount");
const search = document.getElementById("searchTabs");
const sessionName = document.getElementById("sessionName");
const saveButton = document.getElementById("saveSession");
const sessionList = document.getElementById("sessionList");

let allTabs = [];

// Load open tabs
async function loadTabs() {
    try {
        allTabs = await chrome.tabs.query({});

        tabCount.textContent = allTabs.length;

        displayTabs(allTabs);
    } catch (error) {
        console.error("Loading tabs failed:", error);
    }
}

// Display tabs
function displayTabs(tabs) {
    tabList.innerHTML = "";

    if (tabs.length === 0) {
        tabList.innerHTML =
            '<p class="empty-message">No tabs found.</p>';
        return;
    }

    tabs.forEach((tab) => {
        const item = document.createElement("div");
        item.className = "tab-item";

        // Website icon
        if (tab.favIconUrl) {
            const icon = document.createElement("img");
            icon.className = "tab-icon";
            icon.src = tab.favIconUrl;

            icon.onerror = () => icon.remove();

            item.appendChild(icon);
        }

        // Tab title
        const title = document.createElement("span");
        title.className = "tab-title switch-tab";
        title.textContent = tab.title || "Untitled Tab";
        title.title = tab.title || "Untitled Tab";

        // Switch to selected tab
        title.addEventListener("click", async () => {
            try {
                await chrome.tabs.update(tab.id, {
                    active: true
                });

                await chrome.windows.update(tab.windowId, {
                    focused: true
                });
            } catch (error) {
                console.error("Switch tab error:", error);
            }
        });

        // Close button
        const closeButton = document.createElement("button");
        closeButton.className = "close-btn";
        closeButton.textContent = "✕";

        closeButton.addEventListener("click", async () => {
            try {
                await chrome.tabs.remove(tab.id);
                await loadTabs();
            } catch (error) {
                console.error("Close tab error:", error);
            }
        });

        item.appendChild(title);
        item.appendChild(closeButton);
        tabList.appendChild(item);
    });
}

// Search open tabs
search.addEventListener("input", () => {
    const keyword = search.value.trim().toLowerCase();

    const filtered = allTabs.filter((tab) =>
        (tab.title || "").toLowerCase().includes(keyword) ||
        (tab.url || "").toLowerCase().includes(keyword)
    );

    displayTabs(filtered);
});

// Save session
saveButton.addEventListener("click", async () => {
    try {
        const name = sessionName.value.trim();

        if (!name) {
            alert("Enter a session name!");
            return;
        }

        const tabs = await chrome.tabs.query({});

        const savedTabs = tabs
            .filter((tab) =>
                tab.url && /^https?:\/\//i.test(tab.url)
            )
            .map((tab) => ({
                title: tab.title || "Website",
                url: tab.url
            }));

        if (savedTabs.length === 0) {
            alert("No website tabs available to save.");
            return;
        }

        const data = await chrome.storage.local.get("sessions");
        const sessions = data.sessions || [];

        sessions.push({
            id: Date.now(),
            name: name,
            tabs: savedTabs
        });

        await chrome.storage.local.set({ sessions });

        sessionName.value = "";

        await loadSessions();

        alert("Session saved successfully!");

    } catch (error) {
        console.error("Save error:", error);
        alert("Unable to save session.");
    }
});

// Load saved sessions
async function loadSessions() {
    try {
        const data = await chrome.storage.local.get("sessions");
        const sessions = data.sessions || [];

        sessionList.innerHTML = "";

        if (sessions.length === 0) {
            sessionList.innerHTML =
                '<p class="empty-message">No saved sessions yet.</p>';
            return;
        }

        sessions.forEach((session) => {
            const item = document.createElement("div");
            item.className = "session-item";

            const title = document.createElement("span");
            title.className = "tab-title";
            title.textContent =
                `${session.name} (${session.tabs.length})`;

            // Restore session
            const restoreButton = document.createElement("button");
            restoreButton.className = "restore-btn";
            restoreButton.textContent = "Open";

            restoreButton.addEventListener("click", async () => {
                try {
                    await chrome.windows.create({
                        url: session.tabs.map((tab) => tab.url)
                    });
                } catch (error) {
                    console.error("Restore error:", error);
                }
            });

            // Delete session
            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-btn";
            deleteButton.textContent = "✕";

            deleteButton.addEventListener("click", async () => {
                if (!confirm("Delete this saved session?")) {
                    return;
                }

                try {
                    const data =
                        await chrome.storage.local.get("sessions");

                    const updated = (data.sessions || []).filter(
                        (s) => s.id !== session.id
                    );

                    await chrome.storage.local.set({
                        sessions: updated
                    });

                    await loadSessions();

                } catch (error) {
                    console.error("Delete error:", error);
                }
            });

            item.appendChild(title);
            item.appendChild(restoreButton);
            item.appendChild(deleteButton);

            sessionList.appendChild(item);
        });

    } catch (error) {
        console.error("Session loading error:", error);
    }
}

// Initialize
loadTabs();
loadSessions();