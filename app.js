const cfg = window.WEDDING_CONFIG || {};
const SCRIPT_URL = cfg.appsScriptUrl || "";

let audioCtx = null;
let isPlaying = false;
let melodyTimer = null;
let invitationOpened = false;

function openInvitation() {
  if (invitationOpened) return;
  invitationOpened = true;

  const screen = document.getElementById("envelope-screen");
  const envelope = document.getElementById("envelopeBox");
  const audioBtn = document.getElementById("audioToggle");

  document.body.classList.remove("locked");
  document.body.style.overflow = "auto";
  document.body.style.height = "auto";

  if (envelope) {
    envelope.classList.add("opening");
  }

  if (audioBtn) {
    audioBtn.classList.add("visible");
  }

  if (screen) {
    screen.classList.add("opening");
    screen.classList.add("opened");
    screen.style.pointerEvents = "none";
    setTimeout(function () {
      screen.style.display = "none";
    }, 900);
  }

  try {
    startMusic();
  } catch (e) {}
}

window.openInvitation = openInvitation;

document.addEventListener("DOMContentLoaded", function () {
  const screen = document.getElementById("envelope-screen");
  if (screen) {
    screen.addEventListener("click", openInvitation);
  }
});

function scrollToNext() {
  const el = document.getElementById("detailsSection");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}
window.scrollToNext = scrollToNext;

function updateAudioIcon() {
  const soundOn = document.getElementById("iconSoundOn");
  const soundOff = document.getElementById("iconSoundOff");
  if (!soundOn || !soundOff) return;
  soundOn.style.display = isPlaying ? "block" : "none";
  soundOff.style.display = isPlaying ? "none" : "block";
}

function playTone(freq, duration, delay) {
  if (!audioCtx || audioCtx.state === "suspended") return;
  const now = audioCtx.currentTime + (delay || 0);
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function startMusic() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") audioCtx.resume();
    isPlaying = true;
    updateAudioIcon();

    if (melodyTimer) clearInterval(melodyTimer);
    const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
    let step = 0;

    function playBar() {
      if (!isPlaying) return;
      playTone(notes[step % notes.length], 1.1, 0);
      playTone(notes[(step + 2) % notes.length] * 0.5, 1.4, 0.35);
      step++;
    }

    playBar();
    melodyTimer = setInterval(playBar, 1400);
  } catch (e) {}
}

function stopMusic() {
  isPlaying = false;
  if (melodyTimer) {
    clearInterval(melodyTimer);
    melodyTimer = null;
  }
  updateAudioIcon();
}

const audioToggleBtn = document.getElementById("audioToggle");
if (audioToggleBtn) {
  audioToggleBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (isPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  });
}

// العد التنازلي ليوم 31 ديسمبر 2026
function updateCountdown() {
  const targetDate = new Date("2026-12-31T20:00:00+02:00").getTime();
  const diff = Math.max(0, targetDate - Date.now());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  const dEl = document.getElementById("days");
  const hEl = document.getElementById("hours");
  const mEl = document.getElementById("minutes");
  const sEl = document.getElementById("seconds");

  if (dEl) dEl.textContent = String(days).padStart(2, "0");
  if (hEl) hEl.textContent = String(hours).padStart(2, "0");
  if (mEl) mEl.textContent = String(minutes).padStart(2, "0");
  if (sEl) sEl.textContent = String(seconds).padStart(2, "0");
}

updateCountdown();
setInterval(updateCountdown, 1000);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMessages(items) {
  const listEl = document.getElementById("messagesList");
  if (!listEl) return;

  if (!Array.isArray(items) || items.length === 0) {
    listEl.innerHTML = "";
    return;
  }

  listEl.innerHTML = items
    .map(function (m) {
      return (
        '<div style="background:#fff;border:1px solid rgba(184,146,74,0.28);border-radius:12px;padding:12px 14px;margin-bottom:10px;">' +
        '<div style="font-weight:700;color:#4a3525;font-size:0.95rem;">' +
        escapeHtml(m.name) +
        ' <span style="font-weight:400;color:#8c735b;font-size:0.78rem;">(' +
        escapeHtml(m.createdAt || "") +
        ")</span></div>" +
        '<div style="color:#5c4433;margin-top:4px;white-space:pre-wrap;font-size:0.92rem;">' +
        escapeHtml(m.message) +
        "</div></div>"
      );
    })
    .join("");
}

async function loadMessages() {
  if (!SCRIPT_URL || SCRIPT_URL.includes("PASTE_YOUR")) return;
  try {
    const url = new URL(SCRIPT_URL);
    url.searchParams.set("action", "messages");
    url.searchParams.set("t", String(Date.now()));
    const res = await fetch(url.toString(), { method: "GET" });
    const data = await res.json();
    if (data && Array.isArray(data.messages)) {
      renderMessages(data.messages);
    }
  } catch (e) {}
}

loadMessages();

// إرسال النموذج إلى Google Apps Script (يبعت إيميل ويحدّث العرض على الويب)
const rsvpForm = document.getElementById("rsvpForm");
const submitBtn = document.getElementById("submitBtn");
const formStatus = document.getElementById("formStatus");

if (rsvpForm) {
  rsvpForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const nameInput = document.getElementById("guestName");
    const msgInput = document.getElementById("guestMessage");

    const name = nameInput ? nameInput.value.trim() : "";
    const message = msgInput ? msgInput.value.trim() : "";

    const wordsCount = name.split(/\s+/).filter(Boolean).length;
    const msgWords = message.split(/\s+/).filter(Boolean).length;

    if (wordsCount < 2) {
      formStatus.className = "status-msg error";
      formStatus.textContent = "من فضلك اكتب الاسم ثنائي على الأقل.";
      formStatus.style.display = "block";
      return;
    }

    if (msgWords < 2) {
      formStatus.className = "status-msg error";
      formStatus.textContent = "من فضلك اكتب رسالة من كلمتين على الأقل.";
      formStatus.style.display = "block";
      return;
    }

    if (!SCRIPT_URL || SCRIPT_URL.includes("PASTE_YOUR")) {
      formStatus.className = "status-msg error";
      formStatus.textContent = "برجاء إضافة رابط Google Apps Script في ملف config.js أولاً.";
      formStatus.style.display = "block";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "جاري الإرسال...";
    formStatus.style.display = "none";

    try {
      await fetch(SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          name: name,
          message: message
        })
      });

      rsvpForm.reset();
      formStatus.className = "status-msg success";
      formStatus.textContent = "تم إرسال تهنئتك بنجاح، شكراً لمشاركتنا فرحتنا.";
      formStatus.style.display = "block";
      setTimeout(loadMessages, 1000);
    } catch (err) {
      formStatus.className = "status-msg error";
      formStatus.textContent = "حدث خطأ أثناء الإرسال، حاول مرة أخرى.";
      formStatus.style.display = "block";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "إرسال";
    }
  });
}