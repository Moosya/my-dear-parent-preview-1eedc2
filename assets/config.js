// My Dear Parent frontend configuration (TEST MODE).
window.SITE_CONFIG = {
  // Backend API (Railway — Postgres waitlist, Stripe Checkout, intake, portal, analytics, sample call).
  // TEST_MODE stays on until Andrei explicitly approves going live.
  sampleCallUrl: "https://mdp-sample-call-production.up.railway.app",

  // Approved founder credit.
  founderName: "Andrei",

  // Set to false before publishing to hide the local review notice.
  reviewMode: true
};
