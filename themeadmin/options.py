"""Public configuration and opt-in server-side pagination."""
import re
from copy import copy

from django.conf import settings
from django.templatetags.static import static

PRESETS = ("claude", "linear", "vercel", "ocean", "forest", "lavender", "custom")


def asset(path):
    if not path or path.startswith(("/", "https://", "http://")):
        return path
    return static(path)


def options():
    config = getattr(settings, "THEMEADMIN", {})
    theme = config.get("THEME", "claude")
    color = config.get("PRIMARY_COLOR", "")
    radius = config.get("BORDER_RADIUS", "")
    text = ""
    if re.fullmatch(r"#[0-9a-fA-F]{6}", color):
        rgb = (int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
        linear = (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb)
        luminance = sum(v * w for v, w in zip(linear, (.2126, .7152, .0722)))
        text = "#000000" if luminance > .179 else "#ffffff"
    return {
        "title": config.get("SITE_TITLE"),
        "header": config.get("SITE_HEADER"),
        "favicon": asset(config.get("FAVICON")),
        "theme": theme if theme in PRESETS else "claude",
        "primary": color if text else "",
        "on_primary": text,
        "radius": radius if re.fullmatch(r"\d{1,2}(?:\.\d+)?(?:px|rem)", radius) else "",
        "compact": config.get("TABLE_DENSITY") == "compact",
        "dark": config.get("DARK_MODE", True),
        "collapsible": config.get("SIDEBAR_COLLAPSIBLE", True),
        "recent": config.get("SHOW_RECENT_ACTIONS", True),
        "counts": config.get("SHOW_COUNTS", True),
    }


class PageSizeMixin:
    """Use a bounded page size on a request-local copy of the registered admin."""

    def get_changelist_instance(self, request):
        instance = copy(self)
        sizes = sorted({10, 25, 50, 100, self.list_per_page})
        cookie = f"ta_rows_{self.opts.label_lower}_{request.user.pk}"
        value = request.COOKIES.get(cookie)
        if value in {str(size) for size in sizes}:
            instance.list_per_page = int(value)
        cl = super(PageSizeMixin, instance).get_changelist_instance(request)
        cl.themeadmin_sizes = sizes
        cl.themeadmin_cookie = cookie
        return cl
