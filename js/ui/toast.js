/**
 * Kurze Rückmeldungen am unteren Bildschirmrand ("Toast").
 */
import { el } from "./dom.js";

let region;

function getRegion() {
  if (!region) {
    region = el("div", {
      class: "toast-region",
      role: "status",
      "aria-live": "polite",
    });
    document.body.append(region);
  }
  return region;
}

/**
 * @param {string} message
 * @param {'success' | 'error'} type
 */
export function showToast(message, type = "success") {
  const toast = el("div", { class: `toast toast--${type}` }, message);
  getRegion().append(toast);
  setTimeout(() => {
    toast.classList.add("is-leaving");
    toast.addEventListener("animationend", () => toast.remove(), {
      once: true,
    });
  }, 3000);
}
