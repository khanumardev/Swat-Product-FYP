from datetime import datetime
from extensions import db

class UserActivity(db.Model):
    """Track user interactions with products for personalized recommendations"""
    
    __tablename__ = "user_activities"
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    action_type = db.Column(db.String(20), nullable=False)  # 'view', 'cart', 'wishlist', 'purchase'
    weight = db.Column(db.Integer, default=1)  # 1=view, 2=wishlist, 3=cart, 5=purchase
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    user = db.relationship("User", backref=db.backref("activities", lazy="dynamic"))
    product = db.relationship("Product", backref=db.backref("activities", lazy="dynamic"))
    
    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "product_id": self.product_id,
            "action_type": self.action_type,
            "weight": self.weight,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }