"""Smoke checks against the installed wheel. No demo database or fixtures required."""
import django
from django.conf import settings

settings.configure(
    SECRET_KEY="isolated-admin-test",
    ROOT_URLCONF=__name__,
    ALLOWED_HOSTS=["testserver"],
    STATIC_URL="/static/",
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
    INSTALLED_APPS=[
        "themeadmin", "django.contrib.admin", "django.contrib.auth",
        "django.contrib.contenttypes", "django.contrib.sessions",
        "django.contrib.messages", "django.contrib.staticfiles",
    ],
    MIDDLEWARE=[
        "django.contrib.sessions.middleware.SessionMiddleware",
        "django.contrib.auth.middleware.AuthenticationMiddleware",
        "django.contrib.messages.middleware.MessageMiddleware",
    ],
    TEMPLATES=[{
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": [
            "django.template.context_processors.request",
            "django.contrib.auth.context_processors.auth",
            "django.contrib.messages.context_processors.messages",
        ]},
    }],
)
django.setup()

from django.contrib import admin
from django.contrib.auth.models import Permission, User
from django.contrib.staticfiles import finders
from django.core.management import call_command
from django.test import Client, override_settings
from django.urls import path
from themeadmin.options import PageSizeMixin


class Directory(PageSizeMixin, admin.ModelAdmin):
    list_per_page = 25

    def get_queryset(self, request):
        return super().get_queryset(request).filter(username__startswith="member")


site = admin.AdminSite(name="directory")
site.register(User, Directory)
urlpatterns = [path("admin/", site.urls)]
call_command("migrate", verbosity=0)
for filename in ("dist/app.css", "workspace.css", "js/workspace.js", "js/tables.js", "js/forms.js"):
    assert finders.find("themeadmin/" + filename), filename

staff = User.objects.create(username="staff", is_staff=True, is_superuser=True)
viewer = User.objects.create(username="viewer", is_staff=True)
viewer.user_permissions.add(Permission.objects.get(codename="view_user"))
User.objects.bulk_create(User(username=f"member{i}") for i in range(15))
client = Client()
client.force_login(staff)
url = "/admin/auth/user/"
dashboard = client.get("/admin/").content.decode()
assert 'title="Records">15<' in dashboard
assert dashboard.count('id="recent-actions-module"') == 1
html = client.get(url).content.decode()
assert html.count('class="addlink"') == 1, html[:200]
assert client.get(url + "add/").status_code == 200
client.cookies[f"ta_rows_auth.user_{staff.pk}"] = "10"
assert len(client.get(url).context_data["cl"].result_list) == 10
client.cookies[f"ta_rows_auth.user_{staff.pk}"] = "999999"
assert client.get(url).context_data["cl"].list_per_page == 25
assert site.get_model_admin(User).list_per_page == 25

with override_settings(THEMEADMIN={
    "THEME": "forest", "LOGO": "brand/logo.svg", "FAVICON": "brand/favicon.ico",
    "SITE_TITLE": "Staff portal", "SITE_HEADER": "Directory",
    "DARK_MODE": False, "SHOW_COUNTS": False, "SHOW_RECENT_ACTIONS": False,
    "PRIMARY_COLOR": "#123456", "BORDER_RADIUS": "12px", "TABLE_DENSITY": "compact",
}):
    html = client.get("/admin/").content.decode()
    for token in ('data-palette="forest"', '/static/brand/logo.svg', '/static/brand/favicon.ico',
                  'Staff portal', 'Directory', 'data-light-only', 'data-compact', '#123456', '12px'):
        assert token in html, token
    assert 'class="ta-count"' not in html
    assert 'id="recent-actions-module"' not in html

client.force_login(viewer)
html = client.get(url).content.decode()
assert 'class="addlink"' not in html and 'class="ta-add"' not in html
assert client.get(url + "add/").status_code == 403
print("Passed installed-package checks on Django", django.get_version())
