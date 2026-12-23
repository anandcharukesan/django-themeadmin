from django import VERSION, template
from django.conf import settings
from django.utils.safestring import mark_safe

from themeadmin.options import asset, options

register = template.Library()


@register.simple_tag
def themeadmin_header_tools() -> bool:
    """Older admin templates render object-tools inside their own content block."""
    return VERSION >= (6, 1)

_ICON_PATHS = {
    "grid": '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "shield": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    "package": '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    "folder": '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    "tag": '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    "truck": '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    "layers": '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    "message": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    "file": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    "settings": '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
}

_MODEL_ICON_KEYWORDS = (
    ("user", "users"),
    ("account", "users"),
    ("member", "users"),
    ("group", "shield"),
    ("role", "shield"),
    ("perm", "shield"),
    ("auth", "shield"),
    ("product", "package"),
    ("item", "package"),
    ("order", "package"),
    ("categor", "folder"),
    ("folder", "folder"),
    ("tag", "tag"),
    ("label", "tag"),
    ("supplier", "truck"),
    ("vendor", "truck"),
    ("shipping", "truck"),
    ("variant", "layers"),
    ("note", "message"),
    ("comment", "message"),
    ("review", "message"),
    ("setting", "settings"),
    ("config", "settings"),
)


def _render_icon(name: str, css_class: str = "size-4 shrink-0") -> str:
    paths = _ICON_PATHS.get(name, _ICON_PATHS["file"])
    return mark_safe(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" '
        f'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" '
        f'stroke-linejoin="round" class="{css_class}" aria-hidden="true">{paths}</svg>'
    )


@register.simple_tag
def themeadmin_version() -> str:
    from themeadmin import __version__

    return __version__


@register.simple_tag
def themeadmin_logo_url() -> str:
    logo = getattr(settings, "THEMEADMIN", {}).get("LOGO")
    return asset(logo) if logo else getattr(settings, "THEMEADMIN_LOGO", "")


@register.filter
def themeadmin_singular(model):
    return model["model"]._meta.verbose_name if model.get("model") else model.get("object_name")


@register.simple_tag
def themeadmin_options():
    return options()


@register.simple_tag(takes_context=True)
def themeadmin_count(context, model):
    request = context.request
    match = getattr(request, "resolver_match", None)
    site = getattr(getattr(match, "func", None), "admin_site", None)
    if not site or not model.get("admin_url") or not site.is_registered(model.get("model")):
        return None
    admin = site.get_model_admin(model["model"])
    if not admin.show_full_result_count or not admin.has_view_or_change_permission(request):
        return None
    return admin.get_queryset(request).count()


@register.simple_tag
def themeadmin_icon(name: str, css_class: str = "size-4 shrink-0") -> str:
    return _render_icon(name, css_class)


@register.simple_tag
def themeadmin_app_icon(app_label: str, css_class: str = "size-4 shrink-0") -> str:
    key = (app_label or "").lower()
    for needle, icon_name in _MODEL_ICON_KEYWORDS:
        if needle in key:
            return _render_icon(icon_name, css_class)
    return _render_icon("grid", css_class)


@register.simple_tag
def themeadmin_model_icon(model_name: str, css_class: str = "size-4 shrink-0") -> str:
    key = (model_name or "").lower()
    for needle, icon_name in _MODEL_ICON_KEYWORDS:
        if needle in key:
            return _render_icon(icon_name, css_class)
    return _render_icon("file", css_class)


@register.simple_tag
def themeadmin_nav_active(current_path: str, target_url: str) -> bool:
    if not current_path or not target_url:
        return False
    if current_path == target_url:
        return True
    normalized = target_url if target_url.endswith("/") else f"{target_url}/"
    return current_path.startswith(normalized)


@register.simple_tag
def themeadmin_user_initials(user) -> str:
    if not user:
        return "A"
    first = (getattr(user, "first_name", "") or "").strip()
    last = (getattr(user, "last_name", "") or "").strip()
    if first and last:
        return f"{first[0]}{last[0]}".upper()
    if first:
        return first[0].upper()
    username = (getattr(user, "get_username", lambda: "")() or "A").strip()
    return username[:2].upper() if len(username) >= 2 else username.upper()
