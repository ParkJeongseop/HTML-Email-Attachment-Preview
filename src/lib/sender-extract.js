// Shared sender-email parser.
//
// Handles RFC 2822-ish strings like `"Bank Name" <noreply@bank.example>`
// as well as bare addresses. Returns lower-cased email or null.

(function () {
  const ANGLE_EMAIL_RE = /<([^>]+@[^>]+)>/;
  const BARE_EMAIL_RE  = /([\w.+-]+@[\w-]+\.[\w.-]+)/;

  function parse(input) {
    if (!input) return null;
    const s = String(input).trim();
    const angle = s.match(ANGLE_EMAIL_RE);
    if (angle) return angle[1].trim().toLowerCase();
    const bare = s.match(BARE_EMAIL_RE);
    if (bare) return bare[1].trim().toLowerCase();
    return null;
  }

  window.HEAP = window.HEAP || {};
  window.HEAP.sender = { parse };
})();
