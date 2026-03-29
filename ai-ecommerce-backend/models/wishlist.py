from datetime import datetime
from extensions import db


class Wishlist(db.Model):
    """
    Wishlist model — stores products a user wants to save for later.
    """

    __tablename__ = "wishlist_items"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    user = db.relationship("User", backref=db.backref("wishlist_items", lazy="dynamic"))
    product = db.relationship("Product", backref=db.backref("wishlist_items", lazy="dynamic"))

    def to_dict(self):
        """Return a serializable representation of the wishlist item."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "product_id": self.product_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "product": self.product.to_dict() if self.product else None,
        }