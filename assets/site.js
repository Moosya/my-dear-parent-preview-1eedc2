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
  const attributionCode = (value) => {
    const code = (value || "").trim().toLowerCase();
    return /^[a-z2-7]{8}$/.test(code) ? code : "";
  };
  const referralFromUrl = attributionCode(params.get("ref"));
  let referredByCode = referralFromUrl;
  try {
    if (referralFromUrl) window.sessionStorage.setItem("mdp_referred_by", referralFromUrl);
    else referredByCode = attributionCode(window.sessionStorage.getItem("mdp_referred_by"));
  } catch {}
  if (params.has("r")) {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("r");
    try {
      window.history.replaceState(window.history.state, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    } catch {}
  }
  if (params.has("r") && params.get("r")) track("email_return", { code: params.get("r").slice(0, 32) });
  if (params.has("ref") && params.get("ref")) track("ref_visit", { code: params.get("ref").slice(0, 32) });

  track("page_view");

  const form = document.getElementById("waitlist");
  const status = document.getElementById("form-status");
  const success = document.getElementById("success");
  const button = form ? form.querySelector('button[type="submit"]') : null;

  // Public visitors use the waitlist. Hosted checkout is available only through the private test link.
  const checkoutToken = (params.get("test") || "").trim();
  const planDetails = {
    regular: { name: "Regular", price: 19 },
    daily: { name: "Daily", price: 39 },
    more_time: { name: "More Time", price: 59 }
  };
  const textingDetails = {
    reserved: { name: "Reserved", price: 0, label: "Reserved — included" },
    average: { name: "Average", price: 20, label: "Average — +$20/month" },
    chatty: { name: "Chatty", price: 50, label: "Chatty — +$50/month" }
  };
  let selectedPlan = "";
  let privateCheckout = false;
  let checkoutDialog = null;

  const waitlistChoice = document.createElement("p");
  waitlistChoice.className = "fine waitlist-choice";
  waitlistChoice.id = "waitlist-plan-interest";
  waitlistChoice.hidden = true;
  waitlistChoice.setAttribute("aria-live", "polite");
  if (form) form.insertBefore(waitlistChoice, form.firstChild);

  function openCheckout(plan) {
    if (!privateCheckout || !planDetails[plan]) return;
    if (checkoutDialog) checkoutDialog.remove();

    const dialog = document.createElement("dialog");
    checkoutDialog = dialog;
    dialog.className = "checkout-dialog";
    dialog.id = "checkout-dialog";
    dialog.setAttribute("aria-labelledby", "checkout-dialog-title");

    const title = document.createElement("h2");
    title.id = "checkout-dialog-title";
    title.textContent = planDetails[plan].name + " — $" + planDetails[plan].price + "/month";
    dialog.appendChild(title);

    const intro = document.createElement("p");
    intro.className = "fine";
    intro.textContent = referredByCode ? "You were referred by another family. If eligible, your first two weeks are free." : "Your first week is free.";
    dialog.appendChild(intro);

    const cf = document.createElement("form");
    cf.className = "checkout-form";
    dialog.appendChild(cf);

    function field(labelText, name, type, required, value) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.id = "checkout-" + name;
      input.name = name;
      input.type = type;
      input.required = required;
      input.value = value || "";
      input.maxLength = type === "email" ? 160 : 100;
      input.autocomplete = type === "email" ? "email" : "name";
      label.htmlFor = input.id;
      label.textContent = labelText;
      cf.appendChild(label);
      cf.appendChild(input);
    }
    const valueOf = (id) => {
      const el = document.getElementById(id);
      return el ? el.value.trim() : "";
    };
    field("Your name (optional)", "name", "text", false, valueOf("name"));
    field("Your email", "email", "email", true, valueOf("email"));

    const fieldset = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = "Texting (optional upgrade)";
    fieldset.appendChild(legend);
    Object.keys(textingDetails).forEach((tier) => {
      const label = document.createElement("label");
      label.className = "checkout-texting-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "texting_tier";
      radio.value = tier;
      radio.checked = tier === "reserved";
      label.appendChild(radio);
      label.appendChild(document.createTextNode(" " + textingDetails[tier].label));
      fieldset.appendChild(label);
    });
    const textingAddonsEnabled = false; // Carrier registration pending; keep code path intact.
    if (textingAddonsEnabled) cf.appendChild(fieldset);

    const total = document.createElement("p");
    total.className = "checkout-total";
    cf.appendChild(total);
    const updateTotal = () => {
      const checked = cf.querySelector('input[name="texting_tier"]:checked');
      const tier = textingAddonsEnabled && checked ? checked.value : "reserved";
      total.textContent = "After the free week: $" + (planDetails[plan].price + textingDetails[tier].price) + "/month";
    };
    cf.addEventListener("change", updateTotal);
    updateTotal();

    const message = document.createElement("p");
    message.className = "checkout-message";
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");
    cf.appendChild(message);

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "button full";
    submit.textContent = "Continue to checkout";
    cf.appendChild(submit);

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "button secondary full checkout-cancel";
    cancel.textContent = "Back to plans";
    cancel.addEventListener("click", () => dialog.close());
    cf.appendChild(cancel);

    dialog.addEventListener("close", () => {
      dialog.remove();
      if (checkoutDialog === dialog) checkoutDialog = null;
    });

    cf.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      message.textContent = "Opening checkout…";
      try {
        const fd = new FormData(cf);
        const res = await fetch(api + "/api/checkout/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: String(fd.get("email") || "").trim(),
            name: String(fd.get("name") || "").trim(),
            loved_one_state: valueOf("loved_one_state"),
            plan_level: plan,
            texting_tier: fd.get("texting_tier") || "reserved",
            test_token: checkoutToken,
            ...(referredByCode ? { referred_by_code: referredByCode } : {}),
            utm
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok && body.checkout_url && /^https:\/\/checkout\.stripe\.com\//.test(body.checkout_url)) {
          window.location.href = body.checkout_url;
        } else {
          message.textContent = body.message || "Could not open checkout. Please try again.";
          submit.disabled = false;
        }
      } catch {
        message.textContent = "Could not open checkout. Please try again.";
        submit.disabled = false;
      }
    });

    document.body.appendChild(dialog);
    dialog.showModal();
  }

  document.querySelectorAll("[data-plan]").forEach((el) => {
    el.addEventListener("click", (e) => {
      const plan = el.dataset.plan;
      if (!planDetails[plan]) return;
      track("plan_click", { plan_interest: plan, mode: privateCheckout ? "private_test" : "public" });
      if (privateCheckout) {
        e.preventDefault();
        openCheckout(plan);
        return;
      }
      selectedPlan = plan;
      waitlistChoice.textContent = "You're interested in " + planDetails[plan].name + " ($" + planDetails[plan].price + "/month). Request early access and we'll note your choice.";
      waitlistChoice.hidden = false;
    });
  });

  if (api && checkoutToken) {
    fetch(api + "/api/sample-call/status?test=" + encodeURIComponent(checkoutToken))
      .then((r) => r.ok ? r.json() : { enabled: false })
      .then((d) => { privateCheckout = Boolean(d.enabled && d.test_mode && (typeof d.private_checkout === "boolean" ? d.private_checkout : true)); })
      .catch(() => { privateCheckout = false; });
  }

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
  const sampleForm = document.getElementById("sample-form");
  const sampleSoon = document.getElementById("sample-soon");
  const sampleStatus = document.getElementById("sample-status");
  if (sampleForm && sampleSoon && sampleStatus) {
    const testToken = (params.get("test") || "").trim();
    const setStatus = (msg, cls) => {
      sampleStatus.textContent = msg;
      sampleStatus.className = "sample-status" + (cls ? " " + cls : "");
    };
    const showSoon = () => {
      // Fallback copy is injected only when needed so crawlers don't read it in static HTML.
      sampleSoon.replaceChildren();
      const p = document.createElement("p");
      p.append("Sample calls aren't available right now. ");
      const link = document.createElement("a");
      link.href = "#join";
      link.textContent = "Request early access";
      p.append(link);
      p.append(" and we'll email you when your spot is ready.");
      sampleSoon.append(p);
      sampleForm.hidden = true;
      sampleSoon.hidden = false;
    };
    const showForm = () => { sampleForm.hidden = false; sampleSoon.hidden = true; };
    const hoursNotice = document.getElementById("sample-hours");
    const closedMessage = "Sample calls are available between 9 AM and 8 PM Eastern. Please try again then.";
    const easternHour = () => {
      try {
        const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date());
        return Number(parts.find((p) => p.type === "hour").value) % 24;
      } catch { return null; }
    };
    const isOpen = () => {
      const hour = easternHour();
      return hour === null ? true : hour >= 9 && hour < 20;
    };
    const showHours = (open) => {
      if (!hoursNotice) return;
      hoursNotice.textContent = open ? "" : closedMessage;
      hoursNotice.hidden = open;
    };
    let hoursTimer = null;

    if (!api) {
      showSoon();
    } else {
      fetch(api + "/api/sample-call/status" + (testToken ? "?test=" + encodeURIComponent(testToken) : ""))
        .then((r) => r.ok ? r.json() : { enabled: false })
        .then((d) => {
          if (!d.enabled) return showSoon();
          showForm();
          showHours(typeof d.within_hours === "boolean" ? d.within_hours : isOpen());
          hoursTimer = window.setInterval(() => showHours(isOpen()), 60000);
        })
        .catch(showSoon);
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
            test_token: testToken,
            utm
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok) {
          sampleForm.hidden = true;
          if (hoursTimer) window.clearInterval(hoursTimer);
          setStatus(body.message || "Catherine is calling you now.", "ok");
        } else {
          const fallback = {
            bad_phone: "Please enter a valid US phone number with all 10 digits, including the area code.",
            bad_name: "Please enter your first name using letters only.",
            no_consent: "Please check the box to agree to the sample call."
          };
          const message = (typeof body.message === "string" && body.message.trim()) || fallback[body.code] || "Sorry, something went wrong. Please try again.";
          if (body.code === "opening_soon") showSoon();
          if (body.code === "closed") showHours(false);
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
      status.textContent = "Requesting early access…";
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
            plan_interest: selectedPlan,
            botcheck: Boolean(fd.get("botcheck")),
            ...(referredByCode ? { referred_by_code: referredByCode } : {}),
            utm
          })
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.ok) {
          status.textContent = body.message || "You're on the early access list!";
          if (success) success.hidden = false;
          button.textContent = "You're on the early access list";
          button.classList.add("is-done");
        } else {
          status.textContent = body.message || "Could not submit your early access request right now. Please try again.";
          button.disabled = false;
        }
      } catch {
        status.textContent = "Could not reach the early access service. Please try again in a moment.";
        button.disabled = false;
      }
    });
    button.disabled = false;
  }
})();
