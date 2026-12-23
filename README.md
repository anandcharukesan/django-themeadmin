# django-themeadmin

A responsive theme for Django’s built-in admin. Templates, CSS, JavaScript, and icons ship in the Python package. No Node installation, CDN, or database migration is needed for the theme.

Created and maintained by [Anand Charukesan K](https://github.com/anandcharukesan) · [PyPI](https://pypi.org/project/django-themeadmin/) · [MIT License](https://github.com/anandcharukesan/django-themeadmin/blob/main/LICENSE)

## Install from PyPI

Activate your Django project's virtual environment and install the theme. It requires Python 3.10+ and Django 5.2+.

```bash
pip install django-themeadmin
```

To upgrade an existing installation, run

```bash
pip install --upgrade django-themeadmin
```

To pin version 0.2.0, add `django-themeadmin==0.2.0` to `requirements.txt` or run `pip install django-themeadmin==0.2.0`.

## Enable the theme

Put `themeadmin` before Django admin in `settings.py`. Keep your existing apps, middleware, and admin URLs.

```python
INSTALLED_APPS = [
    "themeadmin",
    "django.contrib.admin",
    # ...your existing apps, including django.contrib.staticfiles
]
```

Use Django’s app template loader (`APP_DIRS=True` in a standard project). Restart the server. For deployments that serve collected static files, run `python manage.py collectstatic --noinput` and refresh your static asset cache.

![Dashboard with favorite models, record counts, quick actions, and recent edits](https://raw.githubusercontent.com/anandcharukesan/django-themeadmin/main/docs/dashboard.png)

## Customize in settings.py

All keys are optional. The defaults use warm neutrals and terracotta. To use another palette, start with `THEMEADMIN = {"THEME": "forest"}`.

```python
THEMEADMIN = {
    "SITE_TITLE": "Admin portal",
    "SITE_HEADER": "My company",
    # "LOGO": "brand/logo.svg",
    # "FAVICON": "brand/favicon.ico",
    "THEME": "claude",
    # "PRIMARY_COLOR": "#B45130",
    "BORDER_RADIUS": "10px",
    "DARK_MODE": True,
    "SIDEBAR_COLLAPSIBLE": True,
    "TABLE_DENSITY": "comfortable",
    "SHOW_RECENT_ACTIONS": True,
    "SHOW_COUNTS": True,
}
```

| Option | Behavior |
| --- | --- |
| `THEME` | `claude`, `linear`, `vercel`, `ocean`, `forest`, `lavender`, or `custom` |
| `PRIMARY_COLOR` | Optional six-digit hex override for both modes. Button text uses black or white based on luminance. Check link contrast when picking a color. |
| `LOGO`, `FAVICON` | Static paths such as `brand/logo.svg`, absolute paths, or full HTTPS URLs. The older `THEMEADMIN_LOGO` URL setting still works. |
| `BORDER_RADIUS` | CSS size in px or rem for controls and cards. |
| `DARK_MODE` | True enables Django’s light, dark, and automatic switch. False locks the theme to light. |
| `SIDEBAR_COLLAPSIBLE` | False keeps the desktop sidebar expanded. Mobile uses a drawer. |
| `TABLE_DENSITY` | `comfortable` or `compact` |
| `SHOW_RECENT_ACTIONS` | Toggle the current user's dashboard activity. |
| `SHOW_COUNTS` | Counts use each visible model’s `ModelAdmin.get_queryset(request)` and add one count query per eligible model. Set to False for large catalogs or custom access rules outside that queryset. Models with `show_full_result_count = False` are skipped. |

### Override the full color palette

1. Copy [theme.css](https://github.com/anandcharukesan/django-themeadmin/blob/main/themeadmin/static/themeadmin/theme.css) into `static/themeadmin/theme.css` next to your project’s `manage.py`. Keep the light and dark variable sets.
2. Add `BASE_DIR / "static"` to `STATICFILES_DIRS`. Use a different directory for `STATIC_ROOT`, such as `BASE_DIR / "staticfiles"`.
3. Choose `"THEME": "custom"` and remove `PRIMARY_COLOR` to let the file control both modes. Use `python manage.py findstatic themeadmin/theme.css --first` to confirm the path. Keep your changes in the project so package upgrades preserve them.

## Navigate

Press **Ctrl+K** or **⌘K** to find an accessible model or Add action. Arrow keys move through results. Enter opens a result and Escape closes the search. The sidebar + links follow Django’s add permissions.

Star a model on the dashboard or its list page. The dashboard offers up to three Add shortcuts based on favorites and visit frequency. The sidebar remembers expanded groups and shows recently visited models. Search and favorites use the standard Django navigation sidebar.

![Keyboard search for products and variants](https://raw.githubusercontent.com/anandcharukesan/django-themeadmin/main/docs/search.png)

## Work with lists

Open **Filters** to narrow results. Use **Saved filters** to name the current query and reopen it later. Only save searches that are appropriate to keep on this device. Filter query strings, favorites, visit history and column preferences are stored in browser storage scoped to the site and account. They do not sync between devices.

Drag a column divider or focus it and use the left and right arrows. **Columns** hides non-interactive columns and restores defaults. The bulk action button activates once you select an action and at least one row. Status styling is applied to simple status/state cells. Editable controls keep their Django behavior.

![Product list with table controls and status colors in dark mode](https://raw.githubusercontent.com/anandcharukesan/django-themeadmin/main/docs/table.png)

### Optional server-side page size selector

Add the mixin before your existing admin base class. No changes are needed to use other features.

```python
from django.contrib import admin
from themeadmin.options import PageSizeMixin
from .models import Student

@admin.register(Student)
class StudentAdmin(PageSizeMixin, admin.ModelAdmin):
    list_per_page = 25
```

Rows offers 10, 25, 50, 100 and the configured default. The current choice uses a model-specific session cookie. Django paginates on the server. The mixin keeps the registered admin instance unchanged.

## Edit records

Simple adjacent fields can share a row on wide screens. Named fieldsets collapse independently. Drop a local file onto an upload field or use the standard chooser. Common raster image files get a preview. Django handles validation and saving. Unsaved edits trigger the browser’s leave-page warning where supported. Mobile forms move secondary actions under **More** when space permits. Delete dialogs retain Django’s object summary and confirmation form.

![Mobile editing with sticky actions](https://raw.githubusercontent.com/anandcharukesan/django-themeadmin/main/docs/form.png)

## Compatibility checks

To test the latest development version with Git installed, run

```bash
python -m pip install --upgrade "git+https://github.com/anandcharukesan/django-themeadmin.git@main"
```

The GitHub Actions workflow installs the package with each supported Django minor series and checks permissions, static files, templates, settings and pagination against an in-memory database. To run locally in a test environment, install the project with `python -m pip install .` and run `python .github/check_admin.py`.

## License

Copyright © 2026 [Anand Charukesan K](https://github.com/anandcharukesan).

django-themeadmin is available under the [MIT License](https://github.com/anandcharukesan/django-themeadmin/blob/main/LICENSE). See [third-party notices](https://github.com/anandcharukesan/django-themeadmin/blob/main/LICENSE-THIRD-PARTY) for Basecoat and Tailwind CSS.
