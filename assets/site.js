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
