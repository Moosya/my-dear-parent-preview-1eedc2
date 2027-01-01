(() => {
  const cfg = window.SITE_CONFIG || {};
  const ready = (v) => typeof v === "string" && v.length > 0 && !v.includes("TODO");
  const formReady = ready(cfg.formEndpoint) && ready(cfg.accessKey);
  const reserveReady = cfg.reviewMode === false && ready(cfg.reservationUrl) && cfg.reservationUrl.startsWith("https://");

  document.querySelectorAll("[data-founder]").forEach((el) => { el.textContent = cfg.founderName || "[Founder name]"; });
  const review = document.getElementById("review");
  if (review) review.hidden = !cfg.reviewMode;

  const params = new URLSearchParams(window.location.search);
  const source = (params.get("utm_content") || params.get("utm_source") || "direct").slice(0, 80);

  const form = document.getElementById("waitlist");
  const status = document.getElementById("form-status");
  const success = document.getElementById("success");
  const button = form.querySelector('button[type="submit"]');

  document.querySelectorAll("[data-reserve]").forEach((el) => {
    if (reserveReady) {
      el.setAttribute("href", cfg.reservationUrl);
      el.rel = "noopener";
    } else {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const note = el.parentElement.querySelector(".reserve-note");
        if (note) note.textContent = "Preview only: card reservations are not connected yet.";
      });
    }
  });

  const callAudio = document.getElementById("call-audio");
  const callPlay = document.getElementById("call-play");
  if (callAudio && callPlay) {
    const action = document.getElementById("call-action");
    const time = document.getElementById("call-time");
    const progress = document.getElementById("call-progress");
    const error = document.getElementById("call-error");
    const format = (seconds) => {
      const s = Math.max(0, Math.round(seconds));
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    };
    const update = () => {
      const duration = Number.isFinite(callAudio.duration) && callAudio.duration > 0 ? callAudio.duration : 69;
      const current = callAudio.currentTime || 0;
      const playing = !callAudio.paused && !callAudio.ended;
      callPlay.classList.toggle("is-playing", playing);
      action.textContent = playing ? "Pause" : "Play";
      time.textContent = current > 0 && !callAudio.ended ? format(Math.min(current, duration)) + " / " + format(duration) : format(duration);
      progress.style.width = (Math.min(100, current / duration * 100)) + "%";
    };
    const failed = () => {
      update();
      error.textContent = "The sample couldn't play. Please tap Play to try again.";
      error.hidden = false;
    };
    callPlay.addEventListener("click", () => {
      error.hidden = true;
      if (!callAudio.paused && !callAudio.ended) {
        callAudio.pause();
      } else {
        if (callAudio.ended) callAudio.currentTime = 0;
        try {
          const result = callAudio.play();
          if (result && typeof result.catch === "function") result.catch(failed);
        } catch (e) {
          failed();
        }
      }
    });
    ["play", "pause", "timeupdate", "loadedmetadata", "ended"].forEach((event) => callAudio.addEventListener(event, update));
    callAudio.addEventListener("ended", () => { callAudio.currentTime = 0; update(); });
    callAudio.addEventListener("error", failed);
    update();
  }


  const sampleForm = document.getElementById("sample-form");
  const sampleSoon = document.getElementById("sample-soon");
  const sampleStatus = document.getElementById("sample-status");
  if (sampleForm && sampleSoon && sampleStatus) {
    const api = (cfg.sampleCallUrl || "").replace(/\/$/, "");
    const testToken = (params.get("test") || "").slice(0, 200);
    const setStatus = (text, kind) => {
      sampleStatus.textContent = text;
      sampleStatus.classList.toggle("is-error", kind === "error");
      sampleStatus.classList.toggle("is-ok", kind === "ok");
    };
    const showSoon = () => { sampleForm.hidden = true; sampleSoon.hidden = false; };
    if (!api) {
      showSoon();
    } else {
      fetch(api + "/api/sample-call/status?test=" + encodeURIComponent(testToken))
        .then((r) => r.json())
        .then((d) => { if (d && d.enabled) sampleForm.hidden = false; else showSoon(); })
        .catch(() => showSoon());
    }
    sampleForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = sampleForm.querySelector('button[type="submit"]');
      const first = document.getElementById("sample-name").value.trim();
      const phone = document.getElementById("sample-phone").value.trim();
      const consent = document.getElementById("sample-consent").checked;
      if (!first) return setStatus("Please enter your first name.", "error");
      if (!phone) return setStatus("Please enter your US phone number.", "error");
      if (!consent) return setStatus("Please check the box to agree to the sample call.", "error");
      btn.disabled = true;
      setStatus("Starting your call…", "");
      try {
        const res = await fetch(api + "/api/sample-call", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            first_name: first,
            phone,
            consent,
            zq_trap: document.getElementById("zq-trap").value,
            test_token: testToken
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok) {
          sampleForm.hidden = true;
          setStatus(body.message || "Your companion is calling you now.", "ok");
        } else {
          const fallback = {
            bad_phone: "Please enter a valid US phone number with all 10 digits, including the area code.",
            bad_name: "Please enter your first name using letters only.",
            no_consent: "Please check the box to agree to the sample call."
          };
          const message = (typeof body.message === "string" && body.message.trim()) || fallback[body.code] || "Sorry, something went wrong. Please try again.";
          if (body.code === "opening_soon") showSoon();
          setStatus(message, "error");
          btn.disabled = false;
        }
      } catch {
        setStatus("Sorry, we couldn't reach the calling service. Please try again in a moment.", "error");
        btn.disabled = false;
      }
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    if (cfg.reviewMode !== false || !formReady) {
      success.hidden = true;
      status.textContent = "Preview only, nothing was sent. Feel free to keep looking around.";
      return;
    }
  });
  button.disabled = false;
})();
