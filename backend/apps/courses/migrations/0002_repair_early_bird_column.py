from django.db import migrations


def ensure_early_bird_column(apps, schema_editor):
    Course = apps.get_model("courses", "Course")
    table = Course._meta.db_table

    with schema_editor.connection.cursor() as cursor:
        columns = {
            column.name
            for column in schema_editor.connection.introspection.get_table_description(
                cursor, table
            )
        }

    if "early_bird_ends_at" not in columns:
        schema_editor.add_field(
            Course,
            Course._meta.get_field("early_bird_ends_at"),
        )


class Migration(migrations.Migration):
    dependencies = [
        ("courses", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            ensure_early_bird_column,
            migrations.RunPython.noop,
        ),
    ]