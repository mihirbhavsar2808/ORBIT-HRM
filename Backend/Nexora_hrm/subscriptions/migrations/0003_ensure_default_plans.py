from django.db import migrations
from subscriptions.defaults import ensure_default_plans


def seed_canonical_plans(apps, schema_editor):
    Plan = apps.get_model("subscriptions", "Plan")
    ensure_default_plans(Plan)


class Migration(migrations.Migration):

    dependencies = [
        ("subscriptions", "0002_plan_is_default_alter_payment_subscription"),
    ]

    operations = [
        migrations.RunPython(seed_canonical_plans, reverse_code=migrations.RunPython.noop),
    ]
