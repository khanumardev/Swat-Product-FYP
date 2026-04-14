from datetime import datetime
from extensions import db


class UserInteraction(db.Model):
    """Track user interactions with products for personalization"""
    
    __tablename__ = "user_interactions"
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    interaction_type = db.Column(db.String(20), nullable=False)  # view, cart, wishlist, purchase
    weight = db.Column(db.Float, default=1.0)  # Importance weight
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship("User", backref=db.backref("interactions", lazy="dynamic"))
    product = db.relationship("Product", backref=db.backref("interactions", lazy="dynamic"))
    
    __table_args__ = (db.UniqueConstraint('user_id', 'product_id', 'interaction_type', 
                                           name='unique_user_product_interaction'),)
    
    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "product_id": self.product_id,
            "interaction_type": self.interaction_type,
            "weight": self.weight,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }