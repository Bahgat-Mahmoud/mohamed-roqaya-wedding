(function () {
  const cfg = window.WEDDING_CONFIG || {};
  const form = document.getElementById("rsvpForm");
  const submitBtn = document.getElementById("submitBtn");
  const statusMsg = document.getElementById("statusMsg");
  const messagesList = document.getElementById("messagesList");
  const refreshBtn = document.getElementById("refreshMessagesBtn");

  function setStatus(type, text) {
    statusMsg.className = "status-msg " + type;
    statusMsg.textContent = text;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderMessages(items) {
    if (!Array.isArray(items) || items.length === 0) {
      messagesList.innerHTML = '<p style="color:var(--muted); margin:0;">لا توجد رسائل منشورة بعد. كن أول من يكتب تهنئة!</p>';
      return;
    }

    messagesList.innerHTML = items
      .map((item) => {
        const name = escapeHtml(item.name || "ضيف كريم");
        const attendance = escapeHtml(item.attendance || "");
        const count = Number(item.guestsCount || 1);
        const msg = escapeHtml(item.message || "");
        const time = escapeHtml(item.createdAt || "");

        return `
          <article class="msg-item">
            <div class="msg-head">
              <div>
                <strong>${name}</strong>
                ${attendance ? `<span class="badge">${attendance}</span>` : ""}
                <span class="badge">العدد: ${count}</span>
              </div>
              <span style="color:var(--muted); font-size:0.8rem;">${time}</span>
            </div>
            <p class="msg-body">${msg}</p>
          </article>
        `;
      })
      .join("");
  }

  async function loadMessages() {
    if (!cfg.appsScriptUrl || cfg.appsScriptUrl.includes("PASTE_YOUR")) {
      messagesList.innerHTML = '<p style="color:var(--muted); margin:0;">أضف رابط Google Apps Script في ملف config.js لعرض الرسائل.</p>';
      return;
    }

    try {
      const url = new URL(cfg.appsScriptUrl);
      url.searchParams.set("action", "messages");
      url.searchParams.set("t", Date.now().toString());
      const res = await fetch(url.toString(), { method: "GET" });
      const data = await res.json();
      renderMessages(data.messages || []);
    } catch (err) {
      messagesList.innerHTML = '<p style="color:var(--err); margin:0;">تعذر تحميل الرسائل حالياً، حاول التحديث بعد قليل.</p>';
    }
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const guestName = document.getElementById("guestName").value.trim();
    const attendance = document.getElementById("attendance").value;
    const guestsCount = Number(document.getElementById("guestsCount").value || 1);
    const message = document.getElementById("message").value.trim();

    if (!guestName) {
      setStatus("err", "من فضلك اكتب الاسم بالكامل.");
      return;
    }
    if (!message) {
      setStatus("err", "من فضلك اكتب رسالتك أو تهنئتك قبل الإرسال.");
      return;
    }
    if (!cfg.appsScriptUrl || cfg.appsScriptUrl.includes("PASTE_YOUR")) {
      setStatus("err", "برجاء ضبط رابط appsScriptUrl في ملف config.js أولاً.");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "جاري الإرسال...";

    try {
      // إرسال البيانات بصيغة text/plain لتجنب مشاكل CORS مع Apps Script
      await fetch(cfg.appsScriptUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          name: guestName,
          attendance: attendance,
          guestsCount: guestsCount,
          message: message
        })
      });

      form.reset();
      document.getElementById("guestsCount").value = "1";
      setStatus("ok", "تم إرسال رسالتك وتأكيد حضورك بنجاح، وسيتم إرسال إشعار بالبريد الإلكتروني.");
      setTimeout(loadMessages, 1200);
    } catch (err) {
      setStatus("err", "حدث خطأ أثناء الإرسال، برجاء المحاولة مرة أخرى.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "إرسال الرسالة وتأكيد الحضور";
    }
  });

  refreshBtn.addEventListener("click", loadMessages);
  loadMessages();
})();