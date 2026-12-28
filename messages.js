var API_BASE = (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost")
    ? "http://localhost:3000"
    : "https://api-memory-y46i.onrender.com";

let selectedMusic = null;

function detectMusicUrl(raw) {
    try {
        const parsed = new URL(raw.trim());
        if (parsed.protocol !== "https:") return null;
        const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
        if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com" || host === "music.youtube.com") return "youtube";
        if (host === "soundcloud.com" || host === "on.soundcloud.com") return "soundcloud";
        if (host === "open.spotify.com") return "spotify";
        return null;
    } catch {
        return null;
    }
}

function renderSelectedMusic() {
    const box = document.getElementById("music-selected");
    if (!box) return;
    if (!selectedMusic) {
        box.innerHTML = "";
        return;
    }

    const label = selectedMusic.title
        ? `${selectedMusic.artist} - ${selectedMusic.title}`
        : `Attached ${selectedMusic.platform} link`;

    box.innerHTML = `
        <div class="music-selected-chip">
            <div class="chip-info"></div>
            <div class="chip-actions">
                <a class="chip-link" target="_blank" rel="noopener noreferrer" title="Open link to check">↗</a>
                <button type="button" title="Remove">✕</button>
            </div>
        </div>
    `;

    const info = box.querySelector(".chip-info");
    if (selectedMusic.cover && selectedMusic.cover.startsWith("https://")) {
        const img = document.createElement("img");
        img.src = selectedMusic.cover;
        img.alt = "";
        info.appendChild(img);
    }

    const span = document.createElement("span");
    span.textContent = label;
    info.appendChild(span);

    const link = box.querySelector(".chip-link");
    if (selectedMusic.url && selectedMusic.url.startsWith("https://")) {
        link.href = selectedMusic.url;
    } else {
        link.style.display = "none";
    }

    box.querySelector("button").onclick = () => {
        selectedMusic = null;
        renderSelectedMusic();
    };
}

// --- SONG SEARCH ---
const musicInput = document.getElementById("music-input");
const musicSearchBtn = document.getElementById("music-search-btn");
const musicResults = document.getElementById("music-results");

const musicToggleBtn = document.getElementById("music-toggle-btn");
const musicPicker = document.querySelector(".music-picker");

if (musicToggleBtn && musicPicker) {
    musicToggleBtn.addEventListener("click", () => {
        musicPicker.classList.toggle("open");
        if (musicPicker.classList.contains("open") && musicInput) {
            musicInput.focus();
        }
    });
}

async function handleMusicSearch() {
    if (!musicInput || !musicResults) return;
    const query = musicInput.value.trim();
    if (!query) return;

    const platform = detectMusicUrl(query);
    if (platform) {
        selectedMusic = { url: query, platform, title: "", artist: "", cover: "" };
        renderSelectedMusic();
        musicInput.value = "";
        musicResults.style.display = "none";
        return;
    }

    musicResults.style.display = "block";
    musicResults.innerHTML = `<div class="music-result-item">Searching...</div>`;

    try {
        const res = await fetch(`${API_BASE}/api/music/search?q=${encodeURIComponent(query)}`);
        const songs = await res.json();

        if (!songs.length) {
            musicResults.innerHTML = `<div class="music-result-item">No results found.</div>`;
            return;
        }

        musicResults.innerHTML = "";
        songs.forEach((song) => {
            const item = document.createElement("div");
            item.className = "music-result-item";
            item.innerHTML = `<img src="${song.cover}" alt=""><div><strong class="r-title"></strong><br><span class="r-artist"></span></div>`;
            item.querySelector(".r-title").textContent = song.title;
            item.querySelector(".r-artist").textContent = song.artist;
            item.onclick = () => {
                selectedMusic = song;
                renderSelectedMusic();
                musicResults.style.display = "none";
                musicInput.value = "";
                if (musicPicker) musicPicker.classList.remove("open");
            };
            musicResults.appendChild(item);
        });
    } catch {
        musicResults.innerHTML = `<div class="music-result-item">Search failed.</div>`;
    }
}

if (musicSearchBtn) musicSearchBtn.addEventListener("click", handleMusicSearch);
if (musicInput) {
    musicInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleMusicSearch();
        }
    });
}

// --- SEND MESSAGE (+ OPTIONAL MUSIC) ---
const msgBtn = document.querySelector(".msg-submit");
if (msgBtn) {
    msgBtn.addEventListener("click", async () => {
        const input = document.getElementById("msg-input");
        const status = document.getElementById("msg-status");
        const val = input.value.trim();

        // Auto-attach if they pasted a link without clicking Search
        if (!selectedMusic && musicInput && musicInput.value.trim()) {
            const platform = detectMusicUrl(musicInput.value.trim());
            if (platform) {
                selectedMusic = { url: musicInput.value.trim(), platform, title: "", artist: "", cover: "" };
            }
        }

        if (!val && !selectedMusic) {
            status.textContent = "Empty!";
            setTimeout(() => { status.textContent = ""; }, 2000);
            return;
        }

        msgBtn.disabled = true;
        msgBtn.style.opacity = "0.5";
        status.textContent = "Sending...";

        const site = window.location.pathname.includes("gimmicks") ? "neocities" : "github";

        try {
            const res = await fetch(`${API_BASE}/api/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: val, site, music: selectedMusic }),
            });

            if (!res.ok) throw new Error("Failed");

            status.textContent = "Sent message";
            input.value = "";
            if (musicInput) musicInput.value = "";
            selectedMusic = null;
            renderSelectedMusic();
            if (musicResults) musicResults.style.display = "none";

            msgBtn.disabled = false;
            msgBtn.style.opacity = "1";
            setTimeout(() => { status.textContent = ""; }, 3000);
        } catch (e) {
            status.textContent = "Error!";
            msgBtn.disabled = false;
            msgBtn.style.opacity = "1";
            setTimeout(() => { status.textContent = ""; }, 3000);
        }
    });
}

// Helper to build a safe clickable music card
function buildMusicCard(music) {
    if (!music || !music.url || !music.url.startsWith("https://")) return null;
    const a = document.createElement("a");
    a.className = "music-card";
    a.href = music.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.onclick = (e) => e.stopPropagation(); // Don't open zoom modal when clicking the song

    if (music.cover && music.cover.startsWith("https://")) {
        const img = document.createElement("img");
        img.src = music.cover;
        img.alt = "";
        a.appendChild(img);
    }

    const info = document.createElement("span");
    info.textContent = music.title
        ? `${music.artist} - ${music.title} ↗`
        : `Open on ${music.platform} ↗`;
    a.appendChild(info);
    return a;
}

// --- SHOW ALL MESSAGES ---
async function fetchMessages() {
    const display = document.querySelector(".message-display");
    if (!display) return;

    try {
        const response = await fetch(`${API_BASE}/api/messages`);
        const messages = await response.json();

        display.innerHTML = "";
        messages.forEach((item) => {
            const d = new Date(item.createdAt);
            const dateOnly = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;

            const div = document.createElement("div");
            div.className = "anon-post";
            div.style.cursor = "zoom-in";

            div.innerHTML = `
                <div class="anon-header">
                    <strong>Anon:</strong>
                    <span>${dateOnly}</span>
                </div>
                <div class="msg-body"></div>
            `;

            div.querySelector(".msg-body").textContent = item.text || "";

            const card = buildMusicCard(item.music);
            if (card) div.appendChild(card);

            div.onclick = function () {
                const modal = document.getElementById("msg-modal");
                const mBody = document.getElementById("modal-body");
                const mDate = document.getElementById("modal-date");
                mBody.textContent = item.text || "";
                const modalCard = buildMusicCard(item.music);
                if (modalCard) mBody.appendChild(modalCard);
                mDate.textContent = dateOnly;
                modal.style.display = "flex";
            };

            display.appendChild(div);
        });
    } catch (e) {
        console.error(e);
        display.textContent = "Error loading messages.";
    }
}

fetchMessages();