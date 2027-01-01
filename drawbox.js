var API_BASE = (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost")
    ? "http://localhost:3000"
    : "https://api-memory-y46i.onrender.com";
    
let canvas = document.getElementById("drawboxcanvas");
let context;
let restore_array = [];
let start_index = -1;
let stroke_color = "black";
let stroke_width = "2";
let is_drawing = false;

if (canvas) {
    context = canvas.getContext("2d", { willReadFrequently: true });
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);

    canvas.addEventListener("touchstart", start, false);
    canvas.addEventListener("touchmove", draw, false);
    canvas.addEventListener("touchend", stop, false);
    canvas.addEventListener("mousedown", start, false);
    canvas.addEventListener("mousemove", draw, false);
    canvas.addEventListener("mouseup", stop, false);
    canvas.addEventListener("mouseout", stop, false);
}

window.change_color = function (element) { stroke_color = element.style.background; };
window.Restore = function () {
    if (start_index <= 0) { window.Clear(); }
    else { start_index--; restore_array.pop(); context.putImageData(restore_array[start_index], 0, 0); }
};
window.Clear = function () {
    if (!context) return;
    context.fillStyle = "white";
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillRect(0, 0, canvas.width, canvas.height);
    restore_array = []; start_index = -1;
};

function getX(event) {
    const rect = canvas.getBoundingClientRect();
    const clientX = event.clientX !== undefined ? event.clientX : event.targetTouches[0].clientX;
    return (clientX - rect.left) * (canvas.width / rect.width);
}
function getY(event) {
    const rect = canvas.getBoundingClientRect();
    const clientY = event.clientY !== undefined ? event.clientY : event.targetTouches[0].clientY;
    return (clientY - rect.top) * (canvas.height / rect.height);
}
function start(event) {
    is_drawing = true;
    context.beginPath();
    context.moveTo(getX(event), getY(event));
    if (event.type !== "mousedown") event.preventDefault();
}
function draw(event) {
    if (!is_drawing) return;
    context.lineTo(getX(event), getY(event));
    context.strokeStyle = stroke_color;
    context.lineWidth = stroke_width;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
    if (event.type !== "mousemove") event.preventDefault();
}
function stop(event) {
    if (!is_drawing) return;
    context.stroke();
    context.closePath();
    is_drawing = false;
    restore_array.push(context.getImageData(0, 0, canvas.width, canvas.height));
    start_index++;
}
function isCanvasBlank() {
    if (!canvas) return true;
    const ctx = canvas.getContext("2d");
    const pixelBuffer = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
    return !pixelBuffer.some(color => color !== 0xFFFFFFFF);
}

// --- 1. SUBMIT DRAWING TO MONGODB ---
if (document.getElementById("submit")) {
    document.getElementById("submit").addEventListener("click", async function () {
        const btn = document.getElementById("submit");
        const status = document.getElementById("status");

        if (isCanvasBlank()) {
            status.textContent = "Canvas is blank.";
            return;
        }

        btn.disabled = true;
        status.textContent = "Saving...";

        const imageData = canvas.toDataURL("image/png");
        const site = window.location.pathname.includes("gimmicks") ? "neocities" : "github";

        try {
            const res = await fetch(`${API_BASE}/api/drawings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image: imageData, site }),
            });

            if (!res.ok) throw new Error("Failed");

            status.textContent = "Sent!";
            window.Clear();
            btn.disabled = false;
            setTimeout(() => { status.textContent = ""; }, 3000);
        } catch (e) {
            status.textContent = "Error.";
            btn.disabled = false;
            setTimeout(() => { status.textContent = ""; }, 3000);
        }
    });
}

// Lightbox logic
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
if (lightbox && lightboxImg) {
    lightbox.addEventListener("click", () => {
        lightbox.style.display = "none";
        lightbox.classList.remove("is-zoomed");
        lightboxImg.src = "";
    })
    lightboxImg.addEventListener("click", (e) => {
        e.stopPropagation();
        lightbox.classList.toggle("is-zoomed");
    })
}

// --- 2. FETCH DRAWINGS FROM MONGODB ---
async function fetchImages() {
    const gallery = document.getElementById("gallery");
    if (!gallery) return;

    try {
        const response = await fetch(`${API_BASE}/api/drawings`);
        const drawings = await response.json();

        gallery.innerHTML = "";
        drawings.forEach((item) => {
            const d = new Date(item.createdAt);
            const time = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;

            const div = document.createElement("div");
            div.classList.add("image-container");
            div.innerHTML = `<img src="${item.image}"><p>${time}</p>`;

            div.addEventListener("click", () => {
                if (lightbox && lightboxImg) {
                    lightboxImg.src = item.image;
                    lightbox.style.display = "flex";
                }
            });

            gallery.appendChild(div);
        });
    } catch (e) {
        console.error("Error loading drawings:", e);
    }
}

fetchImages();