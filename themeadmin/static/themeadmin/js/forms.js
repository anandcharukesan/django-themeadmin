"use strict";
(() => {
  const {el, button, dialog} = window.themeadmin;
  const confirmation = document.querySelector(".themeadmin-confirm-card");
  if (confirmation?.querySelector(".themeadmin-confirm-actions")) {
    const modal = dialog(confirmation.querySelector("h2").textContent, "ta-confirm");
    modal.querySelector("header").remove();
    modal.append(confirmation);
    modal.oncancel = event => {
      event.preventDefault();
      confirmation.querySelector(".cancel-link")?.click();
    };
    modal.onclose = () => confirmation.querySelector(".cancel-link")?.click();
    modal.showModal();
    confirmation.querySelector(".cancel-link")?.focus({preventScroll:true});
  }

  // Never disable a submitter before the browser has included its name in the POST.
  for (const form of document.querySelectorAll(".change-form #content-main > form, .themeadmin-confirm-actions, #login-form")) {
    const reset = () => form.removeAttribute("aria-busy");
    form.addEventListener("submit", event => {
      if (form.hasAttribute("aria-busy")) { event.preventDefault(); return; }
      form.setAttribute("aria-busy", "true");
      queueMicrotask(() => { if (event.defaultPrevented) reset(); });
      setTimeout(reset, 15000);
    });
    window.addEventListener("pageshow", reset);
  }

  const form = document.querySelector(".change-form #content-main > form");
  if (!form) return;
  const active = document.querySelector("#nav-sidebar .current-model a.themeadmin-nav-link");
  const links = document.querySelectorAll(".breadcrumbs a");
  const cancelUrl = active?.href || links[links.length - 1]?.href;
  if (!document.body.classList.contains("popup") && cancelUrl) {
    for (const row of form.querySelectorAll(".submit-row")) {
      if (row.querySelector(".closelink, .cancel-link")) continue;
      const link = el("a", "Cancel", "ta-button");
      const target = new URL(cancelUrl);
      const filters = new URLSearchParams(location.search).get("_changelist_filters");
      if (filters) target.search = filters;
      link.href = target.href;
      row.append(link);
    }
  }

  const rows = form.querySelectorAll(".submit-row");
  const bottom = rows[rows.length - 1];
  if (bottom && bottom.querySelector("input.default") &&
      bottom.querySelector("input:not(.default), .deletelink-box")) {
    const more = button("More", () => {
      more.setAttribute("aria-expanded", String(bottom.classList.toggle("ta-expanded")));
    }, "ta-button ta-more");
    more.setAttribute("aria-expanded", "false");
    bottom.classList.add("ta-bottom");
    bottom.append(more);
  }

  // Django's calendar shortcuts set values directly without raising input events.
  document.addEventListener("click", event => {
    if (event.target.closest(".calendar td a,.timelist a,.calendar-shortcuts a,.datetimeshortcuts a:not([id])")) mark(event);
  }, true);

  let dirty = false;
  const warn = event => {
    if (dirty && !form.hasAttribute("aria-busy")) {
      event.preventDefault();
      event.returnValue = "";
    }
  };
  function mark(event) {
    if (event.target.matches('input[type="search"], .selector-filter input, .select2-search__field')) return;
    if (!dirty) window.addEventListener("beforeunload", warn);
    dirty = true;
  }
  form.addEventListener("input", mark);
  form.addEventListener("change", mark);
  form.addEventListener("click", event => {
    if (event.target.closest(".selector-add,.selector-remove,.selector-chooseall,.selector-clearall,.inline-deletelink")) mark(event);
  });

  for (const title of form.querySelectorAll("fieldset.aligned > .fieldset-heading")) {
    const group = title.parentElement;
    const toggle = button(title.textContent.trim(), () => {
      const collapsed = group.classList.toggle("ta-folded");
      toggle.setAttribute("aria-expanded", String(!collapsed));
    }, "ta-fold");
    toggle.setAttribute("aria-expanded", "true");
    title.replaceChildren(toggle);
  }
  for (const row of form.querySelectorAll("fieldset.aligned > .form-row")) {
    if (row.querySelector(".form-multiline, textarea, .related-widget-wrapper, .selector, select[multiple], .datetime, input[type=file], .vDateField, .vTimeField, .radiolist")) continue;
    if (row.querySelectorAll("input:not([type=hidden]), select").length === 1) row.classList.add("ta-short");
  }
  for (const row of form.querySelectorAll(".ta-short")) {
    if (!row.previousElementSibling?.classList.contains("ta-short") &&
        !row.nextElementSibling?.classList.contains("ta-short")) row.classList.remove("ta-short");
  }
  function showError(control) {
    if (!control.willValidate || !control.matches("input,select,textarea")) return;
    const parent = control.closest(".fieldBox, .form-row, td");
    if (!parent || !control.id) return;
    const id = control.id + "-ta-error";
    let error = document.getElementById(id);
    const missing = control.value === "" && !control.matches('[type=checkbox], [type=radio], [type=file]') &&
      !control.closest(".inline-group") && [...(control.labels || [])].some(label => label.matches(".required"));
    if (control.validity.valid && !missing) {
      if (error) {
        error.remove();
        control.removeAttribute("aria-errormessage");
        if (!parent.querySelector(".errorlist")) control.removeAttribute("aria-invalid");
      }
      return;
    }
    if (!error) {
      error = el("div", "", "ta-error");
      error.id = id;
      error.setAttribute("role", "alert");
      parent.append(error);
    }
    error.textContent = control.validationMessage || "This field is required.";
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-errormessage", id);
  }
  form.addEventListener("focusout", event => showError(event.target));
  form.addEventListener("input", event => {
    if (event.target.hasAttribute("aria-errormessage")) showError(event.target);
  });
  form.addEventListener("invalid", event => {
    event.target.closest(".ta-folded")?.querySelector(".ta-fold")?.click();
    showError(event.target);
  }, true);

  function uploads(container) {
    for (const input of container.querySelectorAll("input[type=file]")) {
      if (input.disabled || input.closest(".empty-form, .ta-upload")) continue;
      const zone = el("span", "", "ta-upload");
      const preview = el("img");
      preview.hidden = true;
      preview.alt = "Image preview";
      input.before(zone);
      zone.append(input, el("small", "or drop a file here"), preview);
      const present = zone.closest(".file-upload")?.querySelector("a[href]");
      if (present && /\.(png|jpe?g|webp|gif|avif)$/i.test(present.pathname)) {
        preview.src = present.href;
        preview.hidden = false;
      }
      preview.onerror = () => { preview.hidden = true; };
      input.addEventListener("change", () => {
        if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
        const file = input.files[0];
        preview.hidden = !file || !/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type);
        if (!preview.hidden) preview.src = URL.createObjectURL(file);
      });
      zone.ondragover = event => { event.preventDefault(); zone.classList.add("ta-over"); };
      zone.ondragleave = () => zone.classList.remove("ta-over");
      zone.ondrop = event => {
        event.preventDefault();
        zone.classList.remove("ta-over");
        if (input.disabled || !event.dataTransfer.files.length) return;
        const transfer = new DataTransfer();
        for (const file of event.dataTransfer.files) {
          transfer.items.add(file);
          if (!input.multiple) break;
        }
        input.files = transfer.files;
        input.dispatchEvent(new Event("change", {bubbles:true}));
      };
    }
  }
  uploads(form);
  document.addEventListener("formset:added", event => uploads(event.target));
})();
