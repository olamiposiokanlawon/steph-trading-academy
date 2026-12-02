from django.db import models


class Testimonial(models.Model):
    name = models.CharField(max_length=100)
    photo = models.ImageField(upload_to="testimonials/", blank=True)            # small avatar of the student (existing)
    text = models.TextField(blank=True)                                         # now optional when a proof screenshot is provided
    context = models.CharField(max_length=140, blank=True)
    proof_image = models.ImageField(upload_to="testimonials/proof/", blank=True)  # review / proof screenshot
    proof_caption = models.CharField(max_length=200, blank=True)                # short caption shown with the screenshot
    is_published = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name


class Accomplishment(models.Model):
    """Owner's verified highlights: a photo + short caption. Edited in Admin > Accomplishments."""
    title = models.CharField(max_length=200)
    image = models.ImageField(upload_to="accomplishments/", blank=True)
    is_published = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title
