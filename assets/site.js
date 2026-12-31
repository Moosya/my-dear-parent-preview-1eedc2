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
