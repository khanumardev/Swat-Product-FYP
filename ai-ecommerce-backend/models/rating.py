from datetime import datetime
from extensions import db


class Rating(db.Model):
    """User ratings (thumbs up/down) on products"""

    __tablename__ = "ratings"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    vote = db.Column(db.Integer, nullable=False)  # 1 for thumbs up, -1 for thumbs down
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Ensure one vote per user per product
    __table_args__ = (db.UniqueConstraint('user_id', 'product_id', name='unique_user_product_rating'),)

    # Relationships
    user = db.relationship("User", backref=db.backref("ratings", lazy="dynamic"))
    product = db.relationship("Product", backref=db.backref("ratings", lazy="dynamic"))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "product_id": self.product_id,
            "vote": self.vote,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

    def __repr__(self):
        return f"<Rating {self.id} by User {self.user_id} on Product {self.product_id}>"
