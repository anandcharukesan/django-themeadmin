# django-themeadmin

A modern, shadcn-style theme for the built-in Django admin powered by **Basecoat (`1.5.1`)** and **Tailwind CSS v4** — with zero Node, zero build step, and zero CDN required for end users.

`themeadmin` restyles `django.contrib.admin` without replacing it. Your existing models, `ModelAdmin` classes, permissions, inlines, widgets, and third-party admin extensions continue to work as-is.

## Compatibility

- **Django 5.2 LTS** (Python 3.10+) — tested and verified.
- **Django 6.1** (Python 3.12+) — targeted in package metadata and template compatibility; verify on a Python 3.12+ runtime before deploying on Django 6.1.

## Features

- Collapsible left sidebar with app groups, icons, active state, and live model filter (`#nav-filter`); becomes an overlay drawer on mobile and flips to the right in RTL.
- Slim sticky top bar with breadcrumbs, Django's native light / dark / auto theme toggle, and a Basecoat user dropdown menu (preserving CSRF POST logout).
- Zero flash of wrong theme: `ui.js` runs early after Django's `admin/js/theme.js` to sync `html[data-theme]` with `html.dark` and follow `prefers-color-scheme` in `auto` mode.
- Restyled login card, dashboard app cards & recent actions, changelists (search bar, filter panel, date hierarchy, bulk action bar, sticky table header, row hover, pagination), change forms (fieldset cards, inline errors, sticky save bar), inlines, date/time pickers, Select2 autocomplete, `filter_horizontal`/`filter_vertical` multi-selects, popups, messages, delete confirmations, history, and password change pages.
- WCAG AA contrast verified in both light and dark modes, visible keyboard focus rings, `prefers-reduced-motion` support, RTL layout support, and a system font stack.

---

## Install

1. Install the package:

   ```bash
   python -m pip install "git+https://github.com/anandcharukesan/django-themeadmin.git@main"
   ```

   Git must be installed. For a private repository, use an account with read access. To pin a release, replace `main` with a tag or commit hash.

2. Add `"themeadmin"` **above** `"django.contrib.admin"` in `INSTALLED_APPS`:

   ```python
   INSTALLED_APPS = [
       "themeadmin",
       "django.contrib.admin",
       # ...
   ]
   ```

3. Run `collectstatic` when deploying to production:

   ```bash
   python manage.py collectstatic
   ```

No Node.js, CSS compilation, or external CDN is required.

---

## Change Colors

All color tokens live in `themeadmin/static/themeadmin/theme.css` under `html:root` (light) and `html.dark` (dark). The compiled stylesheet (`dist/app.css`) and Django variable bridge (`mapping.css`) read these tokens at runtime — no colors are baked into the build.

To customize colors, place your own `static/themeadmin/theme.css` in a directory listed in `STATICFILES_DIRS`:

```python
# settings.py
STATICFILES_DIRS = [BASE_DIR / "static"]
```

```css
/* static/themeadmin/theme.css */
html:root {
  --background: #ffffff;
  --foreground: #09090b;
  --card: #ffffff;
  --card-foreground: #09090b;
  --popover: #ffffff;
  --popover-foreground: #09090b;
  --primary: #18181b;
  --primary-foreground: #fafafa;
  --secondary: #f4f4f5;
  --secondary-foreground: #18181b;
  --muted: #f4f4f5;
  --muted-foreground: #52525b;
  --accent: #f4f4f5;
  --accent-foreground: #18181b;
  --destructive: #b91c1c;
  --destructive-foreground: #fef2f2;
  --success: #15803d;
  --success-foreground: #f0fdf4;
  --warning: #a16207;
  --warning-foreground: #fefce8;
  --border: #e4e4e7;
  --input: #d4d4d8;
  --ring: #18181b;
}

html.dark {
  --background: #09090b;
  --foreground: #fafafa;
  /* override any dark-mode tokens here */
}
```

Because `theme.css` is loaded last (after Django's CSS, `dist/app.css`, and `mapping.css`), your overrides always win.

---

## Add a Logo

### Option 1: Setting (quickest)

```python
# settings.py
THEMEADMIN_LOGO = "/static/img/logo.svg"
```

### Option 2: Template override

Create `templates/admin/nav_sidebar.html` (or `templates/admin/base_site.html` for pages without the sidebar) and extend the default template while keeping `{{ block.super }}` where appropriate:

```html
{% extends "admin/base_site.html" %}

{% block branding %}
  <div id="site-name" class="themeadmin-brand">
    <a href="{% url 'admin:index' %}" class="themeadmin-brand-link">
      <img src="/static/img/logo.svg" alt="Acme Admin" class="themeadmin-brand-logo">
      <span class="themeadmin-brand-text">Acme Admin</span>
    </a>
  </div>
{% endblock %}
```

---

## Override Templates

`themeadmin` overrides only a small set of templates (`base.html`, `base_site.html`, `nav_sidebar.html`, `color_theme_toggle.html`, `login.html`, `index.html`, `delete_confirmation.html`, `delete_selected_confirmation.html`, `object_history.html`, `registration/password_change_form.html`, `registration/password_change_done.html`). Changelist, change form, inline, and widget templates stay stock Django.

When overriding any template in your project:

1. Place your file under a directory in `TEMPLATES[0]["DIRS"]` (e.g., `templates/admin/change_list.html`).
2. Extend the parent template and keep `{{ block.super }}` in blocks such as `extrastyle`, `extrahead`, and `bodyclass`.
3. Preserve Django's IDs and classes (`#changelist`, `#nav-sidebar`, `#nav-filter`, `#toggle-nav-sidebar`, `#logout-form`, `.theme-toggle`, etc.) so Django's and `themeadmin`'s JavaScript keep working.

---

## License

MIT
