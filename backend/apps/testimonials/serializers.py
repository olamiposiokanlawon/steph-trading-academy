from rest_framework import serializers
from .models import Testimonial, Accomplishment

MAX_IMAGE_MB = 8


def _check_size(f):
    if f and f.size > MAX_IMAGE_MB * 1024 * 1024:
        raise serializers.ValidationError(f"Images must be under {MAX_IMAGE_MB}MB.")
    return f


class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = ["id", "name", "photo", "text", "context", "proof_image", "proof_caption", "is_published", "order"]

    def validate_photo(self, f):
        return _check_size(f)

    def validate_proof_image(self, f):
        return _check_size(f)

    def validate(self, a):
        text = a.get("text", getattr(self.instance, "text", ""))
        proof = a.get("proof_image", getattr(self.instance, "proof_image", None))
        if not (text or "").strip() and not proof:
            raise serializers.ValidationError({"text": ["Add the review text or a proof screenshot."]})
        return a


class AccomplishmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Accomplishment
        fields = ["id", "title", "image", "is_published", "order"]

    def validate_image(self, f):
        return _check_size(f)
