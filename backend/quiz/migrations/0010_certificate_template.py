from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("quiz", "0009_remove_stage_max_difficulty"),
    ]

    operations = [
        migrations.CreateModel(
            name="CertificateTemplate",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("layout", models.JSONField(blank=True, default=dict, verbose_name="maket")),
                ("updated_at", models.DateTimeField(auto_now=True, verbose_name="o‘zgartirilgan")),
            ],
            options={"verbose_name": "sertifikat dizayni", "verbose_name_plural": "sertifikat dizayni"},
        ),
    ]
