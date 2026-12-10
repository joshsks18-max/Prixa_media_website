/**
 * Runs synchronously in <head> before first paint, so the correct theme is applied with no flash.
 * Order: saved preference -> system preference (first visit) -> light (brand default).
 */
export const THEME_STORAGE_KEY = "prixa-theme";

export const themeScript = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var t=(s==="light"||s==="dark")?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",t);}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;
