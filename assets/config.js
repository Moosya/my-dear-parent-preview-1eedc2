// Swap these values before publishing. Nothing is connected yet.
window.SITE_CONFIG = {
  // TODO (form backend): Web3Forms endpoint. Replace TODO_WEB3FORMS_ACCESS_KEY with the key
  // from a free Web3Forms account (https://web3forms.com/). For another JSON form backend,
  // change formEndpoint and clear accessKey or adjust the payload in site.js.
  formEndpoint: "",
  accessKey: "",

  // TODO (card reservation): paste a Stripe Payment Link for $19/month.
  // Recommended: send the link only when a family is ready to start, so the free week
  // starts with the first call. See README notes in ../companion-test-review/.
  reservationUrl: "",

  // Approved founder credit.
  founderName: "Andrei",

  // Set to false before publishing to hide the local review notice.
  reviewMode: true,

  // Sample-call backend (Railway). Test mode stays on until Andrei says otherwise.
  sampleCallUrl: "https://mdp-sample-call-production.up.railway.app"
};
