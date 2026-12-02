import re
from rest_framework import serializers
from .models import AcademySettings, ServiceOffer

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
PUBLIC = ["brand_name", "founder_name", "founder_quote", "logo", "hero_image", "about_image", "band_image",
          "color_bg", "color_ink", "color_accent", "color_dark", "instagram_url", "tiktok_url", "youtube_url",
          "x_url", "telegram_url", "whatsapp", "contact_email", "bank_name", "bank_account_name", "bank_account_number"]


class SettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademySettings
        fields = PUBLIC

    def validate(self, attrs):
        for k, v in attrs.items():
            if k.startswith("color_") and not HEX.match(v):
                raise serializers.ValidationError({k: "Use a hex colour like #a8874f."})
        return attrs


class PublicSettingsSerializer(SettingsSerializer):
    """Bank details are only revealed through the authenticated bank-transfer endpoint."""
    class Meta:
        model = AcademySettings
        fields = [f for f in PUBLIC if not f.startswith("bank_")]
class ServiceOfferSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceOffer
        fields = ["id", "name", "description", "price", "currency", "note", "is_active", "order"]

    def validate_price(self, v):
        if v <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return v
