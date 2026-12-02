from django.db import models


class AcademySettings(models.Model):
    """Singleton row (pk=1) edited from the admin panel."""
    brand_name = models.CharField(max_length=80, default="Steph Trading Academy")
    founder_name = models.CharField(max_length=60, default="Steph")
    founder_quote = models.CharField(max_length=240, blank=True)
    logo = models.ImageField(upload_to="brand/", blank=True)
    hero_image = models.ImageField(upload_to="brand/", blank=True)
    about_image = models.ImageField(upload_to="brand/", blank=True)
    band_image = models.ImageField(upload_to="brand/", blank=True)
    color_bg = models.CharField(max_length=7, default="#f6f1ea")
    color_ink = models.CharField(max_length=7, default="#1b1917")
    color_accent = models.CharField(max_length=7, default="#a8874f")
    color_dark = models.CharField(max_length=7, default="#1b1917")
    instagram_url = models.URLField(blank=True)
    tiktok_url = models.URLField(blank=True)
    youtube_url = models.URLField(blank=True)
    x_url = models.URLField(blank=True)
    telegram_url = models.URLField(blank=True)
    whatsapp = models.CharField(max_length=30, blank=True)
    contact_email = models.EmailField(blank=True)
    bank_name = models.CharField(max_length=80, blank=True)
    bank_account_name = models.CharField(max_length=120, blank=True)
    bank_account_number = models.CharField(max_length=20, blank=True)

    class Meta:
        verbose_name_plural = "Academy settings"

    def save(self, *a, **kw):
        self.pk = 1
        super().save(*a, **kw)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj
class ServiceOffer(models.Model):
    """Extra paid services shown on the website (classes, mentorship). Edited in Admin > Pricing options."""
    NGN, USD = "NGN", "USD"
    CURRENCIES = [(NGN, "Nigerian naira (₦)"), (USD, "US dollars ($)")]
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, choices=CURRENCIES, default=NGN)
    note = models.CharField(max_length=40, blank=True)  # small badge, e.g. "Group"
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.name} ({self.currency} {self.price})"