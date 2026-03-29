from datetime import datetime
from extensions import db


class Product(db.Model):
    """
    Product model for e-commerce catalog.
    """

    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)
    price = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(120), nullable=False)
    # Comma-separated purposes (e.g. "Office Work, Student") for Shop by Purpose filtering
    purpose = db.Column(db.String(100), nullable=True)
    image_url = db.Column(db.String(500), nullable=True)
    stock = db.Column(db.Integer, default=0)
    featured = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    # Add this new field for storing setup items (related products)
    complete_setup_items = db.Column(db.JSON, default=list)  # Stores list of related product objects

    def to_dict(self):
        """Return a serializable representation of the product."""
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "price": self.price,
            "category": self.category,
            "purpose": self.purpose,
            "image_url": self.image_url,
            "stock": self.stock,
            "featured": self.featured,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "complete_setup_items": self.complete_setup_items or [],
        }