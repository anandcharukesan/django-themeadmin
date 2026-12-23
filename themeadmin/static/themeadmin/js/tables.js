"use strict";
(() => {
  const list = document.querySelector("#changelist");
  const form = list?.querySelector("#changelist-form");
  if (!form) return;
  const {read, save, el, button, dialog} = window.themeadmin;
  const scope = location.pathname;
  const table = form.querySelector("#result_list");
  const tools = el("div", "", "ta-tools");
  list.before(tools);
  const params = new URLSearchParams(location.search);
  const panel = list.querySelector("#changelist-filter");
  if (panel) {
    const drawer = dialog(panel.querySelector("h2")?.textContent.trim() || "Filters", "ta-drawer");
    drawer.append(panel);
    const show = button("Filters", () => drawer.showModal());
    show.setAttribute("aria-haspopup", "dialog");
    tools.append(show);
    list.classList.remove("filtered");
  }

  function navigate(query) {
    const target = new URL(location.href);
    target.search = query.toString();
    target.hash = "";
    location.assign(target.href);
  }
  const saved = dialog("Saved filters");
  const savedRows = el("div", "", "ta-saved");
  const saveForm = el("form", "", "ta-save-filter");
  const input = el("input");
  input.required = true;
  input.maxLength = 64;
  input.placeholder = "Name this view";
  input.setAttribute("aria-label", "Filter name");
  const submit = el("button", "Save", "ta-button");
  saveForm.append(input, submit);
  saved.append(savedRows, saveForm);
  const filters = read("filters:" + scope, []);
  function renderFilters() {
    savedRows.replaceChildren();
    filters.forEach(({name, query}, index) => {
      const row = el("div");
      const remove = button("×", () => {
        filters.splice(index, 1);
        save("filters:" + scope, filters);
        renderFilters();
      }, "ta-close");
      remove.setAttribute("aria-label", "Remove " + name);
      row.append(button(name, () => navigate(new URLSearchParams(query))), remove);
      savedRows.append(row);
    });
    if (!filters.length) savedRows.append(el("p", "Apply filters or search, then save this view for later."));
  }
  const view = new URLSearchParams(params);
  for (const key of ["p", "all", "_popup", "_to_field", "e"]) view.delete(key);
  saveForm.hidden = !view.toString();
  saveForm.onsubmit = event => {
    event.preventDefault();
    if (!input.value.trim()) return;
    filters.unshift({name: input.value.trim(), query: view.toString()});
    save("filters:" + scope, filters);
    input.value = "";
    renderFilters();
  };
  if (!document.body.classList.contains("popup") && (panel || list.querySelector("#toolbar") || filters.length)) {
    tools.append(button("Saved filters", () => { renderFilters(); saved.showModal(); }));
  }
  if (view.toString() && !document.body.classList.contains("popup")) {
    tools.append(button("Clear filters", () => navigate("")));
  }
  const config = document.body.dataset;
  if (config.sizes) {
    const label = el("label", "Rows ");
    const size = el("select");
    for (const value of config.sizes.split(",")) size.add(new Option(value, value));
    size.value = config.pageSize;
    size.onchange = () => {
      document.cookie = config.cookie + "=" + size.value + "; Path=" + scope + "; SameSite=Lax";
      params.delete("p");
      params.delete("all");
      navigate(params);
    };
    label.append(size);
    tools.append(label);
  }

  if (!table || !table.tBodies[0]?.rows.length) {
    const empty = el("div", "", "ta-empty");
    empty.append(el("strong", view.toString() ? "No matching records" : "No records yet"));
    if (view.toString()) empty.append(el("p", "Try changing your filters or search terms."));
    else {
      const add = document.querySelector(".object-tools .addlink");
      if (add) {
        const link = el("a", add.textContent.trim(), "ta-button");
        link.href = add.href;
        empty.append(link);
      }
    }
    form.prepend(empty);
    return;
  }

  const columns = dialog("Choose columns");
  const prefs = read("columns:" + scope, {});
  const headers = [...table.tHead.rows[0].cells];
  const resets = [];
  headers.forEach((th, index) => {
    const title = th.textContent.trim();
    if (!title || th.querySelector("input")) return;
    const id = [...th.classList].find(c => c.startsWith("column-")) || String(index);
    const cells = [...table.tBodies[0].rows].filter(r => r.cells.length === headers.length).map(r => r.cells[index]);
    const pref = prefs[id] || (prefs[id] = {});
    const label = el("label");
    const control = el("input");
    control.type = "checkbox";
    control.disabled = !cells.length || cells.some(td => td.matches("th") ||
      td.querySelector("input, select, textarea, .errorlist, a"));
    control.checked = control.disabled || !pref.hidden;
    const handle = el("span", "", "ta-resize");
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-orientation", "vertical");
    handle.setAttribute("aria-label", "Resize " + title);
    handle.setAttribute("aria-valuemin", "80");
    handle.setAttribute("aria-valuemax", "800");
    handle.tabIndex = 0;
    th.append(handle);
    function apply() {
      for (const node of [th, ...cells]) {
        node.hidden = !control.checked;
        node.style.minWidth = node.style.width = pref.width ? pref.width + "px" : "";
      }
      handle.setAttribute("aria-valuenow", String(pref.width || Math.max(80, th.offsetWidth)));
    }
    function store() { save("columns:" + scope, prefs); }
    control.onchange = () => { pref.hidden = !control.checked; apply(); store(); };
    label.append(control, document.createTextNode(title));
    columns.append(label);
    function resize(width) {
      pref.width = Math.max(80, Math.min(800, Math.round(width)));
      apply();
    }
    const direction = document.dir === "rtl" ? -1 : 1;
    handle.onpointerdown = event => {
      event.preventDefault();
      const start = event.clientX;
      const width = th.offsetWidth;
      handle.setPointerCapture(event.pointerId);
      handle.onpointermove = e => resize(width + (e.clientX - start) * direction);
      handle.onlostpointercapture = () => { handle.onpointermove = null; store(); };
    };
    handle.onclick = e => e.stopPropagation();
    handle.onkeydown = e => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      resize(th.offsetWidth + (e.key === "ArrowRight" ? 20 : -20) * direction);
      store();
    };
    resets.push(() => {
      control.checked = true;
      delete pref.hidden;
      delete pref.width;
      apply();
    });
    apply();
  });
  columns.append(button("Reset columns", () => {
    resets.forEach(reset => reset());
    save("columns:" + scope, {});
  }));
  if (resets.length) tools.append(button("Columns", () => columns.showModal()));

  for (const node of table.querySelectorAll("td.field-status, td.field-state, td.field-is_active")) {
    const text = node.textContent.trim();
    if (node.children.length || !text || text.length > 40) continue;
    const badge = el("span", text, "ta-badge");
    if (/^(active|approved|published|paid|complete|completed|enabled)$/i.test(text)) badge.classList.add("ta-good");
    if (/^(rejected|failed|overdue|cancelled|blocked)$/i.test(text)) badge.classList.add("ta-bad");
    node.replaceChildren(badge);
  }

  // Native action checkboxes just select rows. Other editable cells hold pending edits.
  let changed = false;
  table.addEventListener("input", event => {
    if (!event.target.matches(".action-select, #action-toggle")) changed = true;
  });
  form.addEventListener("submit", event => {
    if (!event.defaultPrevented) changed = false;
  });
  window.addEventListener("beforeunload", event => {
    if (changed) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  const bars = [...form.querySelectorAll(".actions")];
  function syncActions() {
    const checked = !!form.querySelector('input[name="_selected_action"]:checked');
    for (const bar of bars) {
      const run = bar.querySelector('button[name="index"]');
      const action = bar.querySelector('select[name="action"]');
      if (!run || !action) continue;
      run.disabled = !checked || !action.value;
      run.title = run.disabled ? "Select rows and an action" : "Run selected action";
      bar.classList.toggle("ta-selected", checked);
    }
  }
  for (const event of ["click", "change", "input"]) {
    form.addEventListener(event, () => queueMicrotask(syncActions));
  }
  window.addEventListener("pageshow", syncActions);
  syncActions();
})();
