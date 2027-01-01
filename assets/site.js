(() => {
  const cfg = window.SITE_CONFIG || {};
  const api = (cfg.sampleCallUrl || "").replace(/\/+$/, "");

  document.querySelectorAll("[data-founder]").forEach((el) => { el.textContent = cfg.founderName || "Andrei"; });
  const review = document.getElementById("review");
  if (review) review.hidden = !cfg.reviewMode;

  const params = new URLSearchParams(window.location.search);
  const utm = {
    utm_source: (params.get("utm_source") || "").slice(0, 80),
    utm_medium: (params.get("utm_medium") || "").slice(0, 80),
    utm_campaign: (params.get("utm_campaign") || "").slice(0, 80),
    utm_content: (params.get("utm_content") || "").slice(0, 80),
  };

  // Privacy-friendly self-logged analytics (zero cookies, zero third-party trackers).
  const track = (event_name, properties = {}) => {
    if (!api) return;
    let referrer_host = "";
    try { referrer_host = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
    fetch(api + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ event_name, utm, referrer_host, path: window.location.pathname, properties })
    }).catch(() => {});
  };
  track("page_view");

  const form = document.getElementById("waitlist");
  const status = document.getElementById("form-status");
  const success = document.getElementById("success");
  const button = form ? form.querySelector('button[type="submit"]') : null;

  // Checkout / Reserve flow (Stripe Hosted Checkout with graceful not-configured fallback).
  document.querySelectorAll("[data-reserve]").forEach((el) => {
    el.addEventListener("click", async (e) => {
      e.preventDefault();
      const note = el.parentElement.querySelector(".reserve-note");
      const emailInput = document.getElementById("email");
      const nameInput = document.getElementById("name");
      const stateInput = document.getElementById("loved_one_state");
      const email = emailInput ? emailInput.value.trim() : "";
      if (!email) {
        if (note) note.textContent = "Enter your email in the form above first, then click Reserve your spot.";
        if (emailInput) emailInput.focus();
        return;
      }
      if (note) note.textContent = "Checking checkout availability…";
      try {
        const res = await fetch(api + "/api/checkout/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            name: nameInput ? nameInput.value.trim() : "",
            loved_one_state: stateInput ? stateInput.value : "",
            plan_level: el.dataset.plan || "daily",
            texting_tier: el.dataset.texting || "reserved",
            utm
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok && body.checkout_url) {
          window.location.href = body.checkout_url;
        } else if (note) {
          note.textContent = body.message || "Online checkout is opening soon. You're on the waitlist and we'll email you when your spot opens.";
        }
      } catch {
        if (note) note.textContent = "Online checkout is opening soon. We'll email you when your spot opens.";
      }
    });
  });

  // Audio sample player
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
    callAudio.addEventListener("loadedmetadata", update);
    callAudio.addEventListener("timeupdate", update);
    callAudio.addEventListener("play", () => { error.hidden = true; update(); });
    callAudio.addEventListener("pause", update);
    callAudio.addEventListener("ended", () => { callAudio.currentTime = 0; update(); });
    callAudio.addEventListener("error", failed);
    callPlay.addEventListener("click", () => {
      error.hidden = true;
      if (callAudio.paused) {
        const p = callAudio.play();
        if (p && typeof p.catch === "function") p.catch(failed);
      } else {
        callAudio.pause();
      }
    });
    update();
  }

  // Sample call form
  const sampleForm = document.getElementById("sample-call-form");
  const sampleSoon = document.getElementById("sample-call-soon");
  const sampleStatus = document.getElementById("sample-call-status");
  if (sampleForm && sampleSoon && sampleStatus) {
    const testToken = (params.get("test") || "").trim();
    const setStatus = (msg, cls) => {
      sampleStatus.textContent = msg;
      sampleStatus.className = "sample-status" + (cls ? " " + cls : "");
    };
    const showSoon = () => { sampleForm.hidden = true; sampleSoon.hidden = false; };
    const showForm = () => { sampleForm.hidden = false; sampleSoon.hidden = true; };

    if (!api) {
      showSoon();
    } else {
      fetch(api + "/api/sample-call/status" + (testToken ? "?test=" + encodeURIComponent(testToken) : ""))
        .then((r) => r.ok ? r.json() : { enabled: false })
        .then((d) => d.enabled ? showForm() : showSoon())
        .catch(showSoon);
    }

    sampleForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = sampleForm.querySelector('button[type="submit"]');
      const first = document.getElementById("sample-first-name").value.trim();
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
            test_token: testToken,
            utm
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok) {
          sampleForm.hidden = true;
          setStatus(body.message || "Catherine is calling you now.", "ok");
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

  // Waitlist form -> Railway Postgres (/api/waitlist)
  if (form && button) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.textContent = "Joining the waitlist…";
      button.disabled = true;
      const fd = new FormData(form);
      try {
        const res = await fetch(api + "/api/waitlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fd.get("name"),
            email: fd.get("email"),
            parent_first_name: fd.get("parent_first_name") || "",
            relationship: fd.get("relationship"),
            loved_one_state: fd.get("loved_one_state"),
            botcheck: Boolean(fd.get("botcheck")),
            utm
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok) {
          status.textContent = body.message || "You're on the waitlist!";
          if (success) success.hidden = false;
        } else {
          status.textContent = body.message || "Could not join the waitlist right now. Please try again.";
          button.disabled = false;
        }
      } catch {
        status.textContent = "Could not reach the waitlist service. Please try again in a moment.";
        button.disabled = false;
      }
    });
    button.disabled = false;
  }
})();
