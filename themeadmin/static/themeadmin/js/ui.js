"use strict";
/*
 * themeadmin UI runtime.
 * 1. Runs synchronously right after Django's admin/js/theme.js so html.dark is
 *    applied before first paint (prevents flash of wrong theme).
 * 2. Wires the collapsible Basecoat sidebar, persisted desktop state, mobile
 *    drawer trigger, and model quick filter (#nav-filter).
 */
(() => {
  const mql = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  const SIDEBAR_KEY = "django.admin.navSidebarIsOpen";
  const FILTER_KEY = "django.admin.navSidebarFilterValue";

  function resolveIsDark() {
    if (document.documentElement.hasAttribute("data-light-only")) return false;
    const attr = document.documentElement.dataset.theme;
    const mode = attr || (() => {
      try {
        return localStorage.getItem("theme") || "auto";
      } catch {
        return "auto";
      }
    })();

    if (mode === "dark") return true;
    if (mode === "light") return false;
    return mql ? mql.matches : false;
  }

  function syncThemeClass() {
    document.documentElement.classList.toggle("dark", resolveIsDark());
  }

  // Run immediately before first paint
  syncThemeClass();

  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "data-theme") {
          syncThemeClass();
          break;
        }
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }

  if (mql) {
    const onSchemeChange = () => {
      if ((document.documentElement.dataset.theme || "auto") === "auto") {
        syncThemeClass();
      }
    };
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onSchemeChange);
    } else if (typeof mql.addListener === "function") {
      mql.addListener(onSchemeChange);
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key === "theme") {
      document.documentElement.dataset.theme = event.newValue || "auto";
      syncThemeClass();
    }
  });

  function initSidebar() {
    const sidebar = document.getElementById("themeadmin-sidebar");
    const toggleBtn = document.getElementById("toggle-nav-sidebar");
    if (!sidebar) return;

    const desktop = matchMedia("(min-width: 768px)");
    const fixed = document.body.hasAttribute("data-fixed-nav");
    function sync() {
      let compact = false;
      try { compact = localStorage.getItem(SIDEBAR_KEY) === "false"; } catch {}
      document.body.classList.toggle("ta-rail", desktop.matches && !fixed && compact);
      if (desktop.matches && toggleBtn) {
        toggleBtn.setAttribute("aria-expanded", String(fixed || !compact));
      }
    }
    desktop.addEventListener("change", sync);
    sync();
    toggleBtn?.addEventListener("click", () => {
      if (!desktop.matches) return sidebar.toggle?.();
      if (fixed) return;
      const compact = document.body.classList.toggle("ta-rail");
      toggleBtn.setAttribute("aria-expanded", String(!compact));
      try { localStorage.setItem(SIDEBAR_KEY, String(!compact)); } catch {}
    });
  }

  function initSidebarFilter() {
    const filterInput = document.getElementById("nav-filter");
    const sidebar = document.getElementById("nav-sidebar");
    const emptyState = document.getElementById("themeadmin-nav-empty");
    if (!filterInput || !sidebar) return;

    const groups = Array.from(sidebar.querySelectorAll("[data-app-group]"));

    function applyFilter(rawValue) {
      const query = document.body.classList.contains("ta-rail") ? "" : (rawValue || "").trim().toLowerCase();
      let totalMatches = 0;

      for (const group of groups) {
        const items = Array.from(group.querySelectorAll(".themeadmin-nav-item"));
        let groupMatches = 0;

        for (const item of items) {
          const haystack = (
            item.dataset.navLabel || item.textContent || ""
          ).toLowerCase();
          const matched = !query || haystack.includes(query);
          item.hidden = !matched;
          if (matched) groupMatches += 1;
        }

        group.hidden = groupMatches === 0;
        if (query && groupMatches > 0) {
          const details = group.querySelector("details");
          if (details) details.open = true;
        }
        totalMatches += groupMatches;
      }

      if (emptyState) {
        emptyState.hidden = !query || totalMatches > 0;
      }
      filterInput.classList.toggle("no-results", Boolean(query) && totalMatches === 0);

      try {
        sessionStorage.setItem(FILTER_KEY, rawValue || "");
      } catch {
        // ignore storage errors
      }
    }

    new MutationObserver(() => applyFilter(filterInput.value)).observe(document.body, {
      attributes: true, attributeFilter: ["class"],
    });
    filterInput.addEventListener("input", () => applyFilter(filterInput.value));
    filterInput.addEventListener("change", () => applyFilter(filterInput.value));
    filterInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        filterInput.value = "";
        applyFilter("");
      }
    });

    try {
      const stored = sessionStorage.getItem(FILTER_KEY);
      if (stored) {
        filterInput.value = stored;
        applyFilter(stored);
      }
    } catch {
      // ignore storage errors
    }
  }

  document.addEventListener("DOMContentLoaded", () => {

    initSidebar();
    initSidebarFilter();
  });

  window.themeadmin = Object.assign(window.themeadmin || {}, {
    syncThemeClass,
    resolveIsDark,
  });
})();
