// Service worker for HTML Email Attachment Preview.
//
// Kept minimal for now. Most work runs in content scripts (the page already has
// the session cookies needed to fetch attachment URLs). This file exists as an
// extension point for any future cross-origin fetch proxy or message routing.

chrome.runtime.onInstalled.addListener(() => {
  // no-op
});
