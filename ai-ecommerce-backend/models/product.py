from datetime import datetime
from extensions import db


class Product(db.Model):

    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)
    price = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(120), nullable=False)
    purpose = db.Column(db.String(100), nullable=True)
    brand = db.Column(db.String(120), nullable=True)
    image_url = db.Column(db.Text, nullable=True)
    stock = db.Column(db.Integer, default=0)
    featured = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    complete_setup_items = db.Column(db.JSON, default=list) 

    def _rating_summary(self):
        """Aggregate thumbs up/down votes into star rating + vote count."""
        from models.rating import Rating

        ratings = Rating.query.filter_by(product_id=self.id).all()
        total_votes = len(ratings)
        if total_votes == 0:
            return 0.0, 0

        thumbs_up = sum(1 for r in ratings if r.vote == 1)
        star_rating = round((thumbs_up / total_votes) * 5, 1)
        return star_rating, total_votes

    def to_dict(self):
        star_rating, rating_count = self._rating_summary()
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "price": self.price,
            "category": self.category,
            "purpose": self.purpose,
            "brand": self.brand or "",
            "image_url": self.image_url,
            "stock": self.stock,
            "featured": self.featured,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "complete_setup_items": self.complete_setup_items or [],
            "rating": star_rating,
            "ratingCount": rating_count,
            "rating_count": rating_count,
        }