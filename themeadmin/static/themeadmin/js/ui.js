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

    const desktopQuery = window.matchMedia
      ? window.matchMedia("(width >= 768px)")
      : null;

    let savedOpen = true;
    try {
      const stored = localStorage.getItem(SIDEBAR_KEY);
      if (stored !== null) savedOpen = stored === "true";
    } catch {
      savedOpen = true;
    }

    sidebar.dataset.initialOpen = String(savedOpen);

    // If Basecoat already initialized before DOMContentLoaded completed, apply saved state
    if (desktopQuery && desktopQuery.matches && typeof sidebar.open === "function") {
      if (savedOpen) sidebar.open();
      else sidebar.close();
    } else if (!savedOpen && (!desktopQuery || desktopQuery.matches)) {
      sidebar.setAttribute("aria-hidden", "true");
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (typeof sidebar.toggle === "function") {
          sidebar.toggle();
        } else {
          const isHidden = sidebar.getAttribute("aria-hidden") === "true";
          sidebar.setAttribute("aria-hidden", String(!isHidden));
        }

        if (desktopQuery && desktopQuery.matches) {
          const isNowOpen = sidebar.getAttribute("aria-hidden") !== "true";
          try {
            localStorage.setItem(SIDEBAR_KEY, String(isNowOpen));
          } catch {
            // ignore storage errors in restricted contexts
          }
        }
      });
    }
  }

  function initSidebarFilter() {
    const filterInput = document.getElementById("nav-filter");
    const sidebar = document.getElementById("nav-sidebar");
    const emptyState = document.getElementById("themeadmin-nav-empty");
    if (!filterInput || !sidebar) return;

    const groups = Array.from(sidebar.querySelectorAll("[data-app-group]"));

    function applyFilter(rawValue) {
      const query = (rawValue || "").trim().toLowerCase();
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

  function initListFilters() {
    const panel = document.getElementById("changelist-filter");
    const heading = panel?.querySelector("h2");
    if (!heading) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "themeadmin-filter-toggle";
    button.textContent = heading.textContent.trim();
    button.setAttribute("aria-controls", panel.id);
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
    });
    panel.before(button);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initListFilters();
    initSidebar();
    initSidebarFilter();
  });

  window.themeadmin = Object.assign(window.themeadmin || {}, {
    syncThemeClass,
    resolveIsDark,
  });
})();
