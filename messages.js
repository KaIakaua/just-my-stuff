var API_BASE = window.API_BASE || "http://localhost:3000";

// --- 1. SEND A MESSAGE ---
const msgBtn = document.querySelector(".msg-submit");
if (msgBtn) {
    msgBtn.addEventListener("click", async () => {
        const input = document.getElementById("msg-input");
        const status = document.getElementById("msg-status");
        const val = input.value.trim();

        if (!val) {
            status.textContent = "Empty!";
            setTimeout(() => { status.textContent = ""; }, 2000);
            return;
        }

        msgBtn.disabled = true;
        msgBtn.style.opacity = "0.5";
        status.textContent = "Sending...";

        try {
            const res = await fetch(`${API_BASE}/api/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: val }),
            });

            if (!res.ok) throw new Error("Failed");

            status.textContent = "Sent message";
            input.value = "";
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

// --- 2. SHOW ALL MESSAGES ---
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

            div.querySelector(".msg-body").textContent = item.text;

            // Zoom modal on click
            div.onclick = function () {
                const modal = document.getElementById("msg-modal");
                const mBody = document.getElementById("modal-body");
                const mDate = document.getElementById("modal-date");
                mBody.textContent = item.text;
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