"use strict";
(() => {
  const body = document.body;
  const key = "themeadmin:" + body.dataset.site + ":" + body.dataset.account + ":";
  function read(name, fallback) {
    try { return JSON.parse(localStorage.getItem(key + name)) ?? fallback; }
    catch { return fallback; }
  }
  function save(name, value) {
    try { localStorage.setItem(key + name, JSON.stringify(value)); } catch {}
  }
  function el(tag, text, css) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.className = css;
    return node;
  }
  function button(label, click, css = "ta-button") {
    const b = el("button", label, css);
    b.type = "button";
    b.addEventListener("click", click);
    return b;
  }
  function dialog(title, css = "") {
    const d = el("dialog", "", "ta-dialog " + css);
    d.setAttribute("aria-label", title);
    const head = el("header");
    const close = button("×", () => d.close(), "ta-close");
    close.setAttribute("aria-label", "Close");
    head.append(el("strong", title), close);
    d.append(head);
    d.addEventListener("click", event => {
      if (event.target !== d) return;
      const r = d.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) d.close();
    });
    body.append(d);
    return d;
  }
  window.themeadmin = Object.assign(window.themeadmin || {}, {read, save, el, button, dialog});

  for (const item of document.querySelectorAll("ul.messagelist > li")) {
    const close = button("×", () => item.remove(), "ta-close");
    close.setAttribute("aria-label", "Dismiss message");
    if (item.matches(".success")) {
      item.classList.add("ta-toast");
      item.setAttribute("role", "status");
      let timer;
      const start = () => { clearTimeout(timer); timer = setTimeout(() => item.remove(), 8000); };
      const stop = () => clearTimeout(timer);
      item.onmouseenter = item.onfocusin = stop;
      item.onmouseleave = item.onfocusout = start;
      start();
    }
    item.append(close);
  }

  const oldTools = document.querySelector("#content-main > ul.object-tools");
  if (oldTools?.children.length) document.querySelector(".themeadmin-page-header")?.append(oldTools);
  const greeting = document.querySelector(".ta-welcome");
  if (greeting && document.documentElement.lang.startsWith("en")) {
    const hour = new Date().getHours();
    greeting.textContent = "Good " + (hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening") +
      ", " + greeting.dataset.name;
  }
  const nav = document.querySelector("#nav-sidebar");
  if (!nav) return;
  const filter = nav.querySelector("#nav-filter");
  if (!filter) return;
  for (const link of nav.querySelectorAll("a")) {
    const name = link.textContent.trim();
    link.title ||= name;
    if (!link.hasAttribute("aria-label")) link.setAttribute("aria-label", name);
  }
  const groups = [...nav.querySelectorAll("[data-app-group]")];
  const models = [...nav.querySelectorAll("li[data-nav-label]")].map(li => {
    const link = li.querySelector("a.themeadmin-nav-link");
    const add = li.querySelector("a.ta-add");
    const name = li.querySelector("span").textContent.trim();
    const group = li.closest("[data-app-group]").querySelector("summary").textContent.trim();
    const id = link?.pathname || add?.pathname;
    if (add) add.title = add.getAttribute("aria-label");
    return {name, group, id, link, add};
  }).filter(m => m.id);
  const byId = id => models.find(m => m.id === id);
  const active = models.find(m => m.link?.matches(".is-active"));
  const pins = new Set(read("pins", []).filter(byId));
  const recent = read("recent", []).filter(byId);
  const visits = read("visits", {});
  if (active) {
    visits[active.id] = (visits[active.id] || 0) + 1;
    save("visits", visits);
    save("recent", [active.id, ...recent.filter(id => id !== active.id)].slice(0, 5));
  }

  function syncGroups() {
    for (const group of groups) {
      const details = group.querySelector("details");
      const storageKey = "open:" + group.dataset.appGroup;
      const forced = body.classList.contains("ta-rail") || !!filter.value;
      details.open = forced || read(storageKey, true);
      details.ontoggle = () => {
        if (!body.classList.contains("ta-rail") && !filter.value) save(storageKey, details.open);
      };
    }
  }
  syncGroups();
  new MutationObserver(syncGroups).observe(body, {attributes: true, attributeFilter: ["class"]});
  function section(id, title, ids) {
    const node = document.getElementById(id);
    if (!node) return;
    node.replaceChildren(el("strong", title));
    const entries = ids.map(byId).filter(m => m?.link);
    node.hidden = !entries.length || !!filter.value;
    for (const m of entries) {
      const a = m.link.cloneNode(true);
      a.removeAttribute("aria-current");
      node.append(a);
    }
  }
  function render() {
    section("ta-pins", "Favorites", [...pins]);
    section("ta-recent", "Recently visited", recent.filter(id => id !== active?.id && !pins.has(id)).slice(0, 3));
    for (const star of document.querySelectorAll("[data-favorite]")) {
      const chosen = pins.has(star.dataset.favorite);
      star.textContent = chosen ? "★" : "☆";
      star.setAttribute("aria-pressed", String(chosen));
    }
    const quick = document.querySelector("#ta-quick");
    if (!quick || !greeting) return;
    greeting.closest(".themeadmin-page-header").append(quick);
    quick.replaceChildren();
    const ranked = models.filter(m => m.add && (pins.has(m.id) || visits[m.id]))
      .sort((a,b) => Number(pins.has(b.id)) - Number(pins.has(a.id)) ||
        (visits[b.id] || 0) - (visits[a.id] || 0));
    for (const m of ranked.slice(0, 3)) {
      const a = el("a", "+ " + m.add.title, "ta-button");
      a.href = m.add.href;
      quick.append(a);
    }
    quick.hidden = !quick.children.length;
  }
  function favorite(m) {
    const star = button("☆", () => {
      if (pins.has(m.id)) pins.delete(m.id); else pins.add(m.id);
      save("pins", [...pins]);
      render();
    }, "ta-star");
    star.dataset.favorite = m.id;
    star.title = "Favorite " + m.name;
    star.setAttribute("aria-label", star.title);
    return star;
  }
  for (const a of document.querySelectorAll(".themeadmin-app-model-name a")) {
    const m = byId(a.pathname);
    if (m) a.closest("li").querySelector(".themeadmin-app-model-actions").prepend(favorite(m));
  }
  if (active) document.querySelector(".themeadmin-page-heading h1")?.append(favorite(active));
  filter.addEventListener("input", () => {
    if (!filter.value) syncGroups();
    render();
  });
  filter.addEventListener("keydown", event => {
    if (event.key === "Escape") { syncGroups(); render(); }
  });
  render();

  const trigger = document.querySelector(".ta-search");
  if (!trigger) return;
  const modal = dialog("Search models and actions", "ta-palette");
  const input = el("input");
  input.type = "search";
  input.placeholder = "Find a model or type Add…";
  input.setAttribute("aria-label", "Search models and actions");
  input.autofocus = true;
  const results = el("div", "", "ta-results");
  modal.append(input, results);
  const commands = models.flatMap(m => [
    m.link && [m.name, m.link.href, m.group],
    m.add && [m.add.title, m.add.href, m.group]
  ]).filter(Boolean);
  function search() {
    results.replaceChildren();
    const words = input.value.toLowerCase().trim().split(/\s+/);
    for (const [title, url, group] of commands) {
      if (!words.every(w => (title + " " + group).toLowerCase().includes(w))) continue;
      const a = el("a", title);
      a.href = url;
      a.append(el("small", group));
      results.append(a);
    }
    if (!results.children.length) results.append(el("p", "No matches found."));
  }
  function open() {
    input.value = "";
    search();
    modal.showModal();
    input.focus();
  }
  trigger.onclick = open;
  if (/Mac/.test(navigator.platform)) trigger.querySelector("kbd").textContent = "⌘ K";
  input.oninput = search;
  modal.onkeydown = event => {
    const links = [...results.querySelectorAll("a")];
    if (event.key === "Enter" && event.target === input) links[0]?.click();
    if (!["ArrowUp","ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const next = links.indexOf(event.target) + (event.key === "ArrowUp" ? -1 : 1);
    (links[next] || input).focus();
  };
  document.addEventListener("keydown", event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
    event.preventDefault();
    if (modal.open) modal.close();
    else if (!document.querySelector("dialog[open]")) open();
  });
})();
