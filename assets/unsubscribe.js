window.addEventListener("DOMContentLoaded", () => {
  const api = ((window.SITE_CONFIG && window.SITE_CONFIG.sampleCallUrl) || "").replace(/\/+$/, "");
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const status = document.getElementById("unsubscribe-status");
  const button = document.getElementById("unsubscribe-confirm");

  function invalid(message) {
    status.textContent = message || "This removal link is invalid. To leave the early access list, email hello@mydearparent.com.";
    button.hidden = true;
  }

  if (!/^[0-9a-f-]{36}\.[0-9a-f]{64}$/i.test(token)) {
    invalid();
    return;
  }

  button.hidden = false;
  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "Removing you from the early access list…";
    try {
      const res = await fetch(api + "/api/waitlist/unsubscribe?" + new URLSearchParams({ token }), {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "List-Unsubscribe=One-Click",
        referrerPolicy: "no-referrer",
        cache: "no-store"
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok && body.removed > 0) {
        invalid(body.message || "You've been removed from the My Dear Parent early access list.");
        window.history.replaceState(null, "", window.location.pathname);
        return;
      }
      if (res.status === 400 || (res.ok && body.ok && body.removed === 0)) {
        invalid(body.message);
        return;
      }
      status.textContent = body.message || "We couldn't remove you right now. Please try again.";
    } catch {
      status.textContent = "We couldn't remove you right now. Please try again or email hello@mydearparent.com.";
    }
    button.disabled = false;
  });
});
