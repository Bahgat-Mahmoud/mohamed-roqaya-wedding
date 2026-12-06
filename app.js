const cfg = window.WEDDING_CONFIG || {};
const SCRIPT_URL = cfg.appsScriptUrl || "";

let audioCtx = null;
let isPlaying = false;
let melodyTimer = null;

function openInvitation() {
  const screen = document.getElementById("envelope-screen");
  const envelope = document.getElementById("envelopeBox");
  if (!screen || !envelope) return;

  envelope.classList.add("opening");
  setTimeout(function () {
    screen.classList.add("fade-out");
    document.body.classList.remove("locked");
    startMusic();
  }, 650);
}

function scrollToNext() {
  const el = document.getElementById("detailsSection");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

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

// إرسال النموذج إلى Google Apps Script (يحفظ في Sheet ويبعت إيميل)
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
      formStatus.textContent = "تم إرسال تهنئتك بنجاح وتسجيلها، شكراً لمشاركتنا فرحتنا.";
      formStatus.style.display = "block";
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