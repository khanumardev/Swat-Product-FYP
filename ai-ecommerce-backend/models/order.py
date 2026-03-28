from datetime import datetime
from extensions import db
import random
import string


def generate_order_number():
    """Generate a unique order number like ORD-20260328-ABC123"""
    date_part = datetime.utcnow().strftime("%Y%m%d")
    random_part = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"ORD-{date_part}-{random_part}"


class Order(db.Model):
    """Order model for storing completed purchases"""

    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(50), unique=True, nullable=False, default=generate_order_number)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Order details
    total_amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending, processing, completed, cancelled
    payment_method = db.Column(db.String(20), nullable=False)  # cash, easypaisa, jazzcash
    
    # Customer information (snapshot at time of order)
    customer_name = db.Column(db.String(100), nullable=False)
    customer_email = db.Column(db.String(150), nullable=False)
    customer_phone = db.Column(db.String(20), nullable=False)
    customer_address = db.Column(db.Text, nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = db.relationship("User", backref=db.backref("orders", lazy="dynamic"))
    items = db.relationship("OrderItem", backref="order", cascade="all, delete-orphan", lazy="dynamic")
    
    def to_dict(self):
        """Return a serializable representation of the order"""
        return {
            "id": self.id,
            "order_number": self.order_number,
            "user_id": self.user_id,
            "total_amount": self.total_amount,
            "status": self.status,
            "payment_method": self.payment_method,
            "customer_name": self.customer_name,
            "customer_email": self.customer_email,
            "customer_phone": self.customer_phone,
            "customer_address": self.customer_address,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "items": [item.to_dict() for item in self.items] if self.items else []
        }


class OrderItem(db.Model):
    """Order items - snapshot of product at time of purchase"""

    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    price_at_time = db.Column(db.Float, nullable=False)  # Snapshot of product price
    product_name = db.Column(db.String(200), nullable=False)  # Snapshot of product name
    product_image = db.Column(db.String(500), nullable=True)  # Snapshot of product image
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    product = db.relationship("Product", backref=db.backref("order_items", lazy="dynamic"))
    
    def to_dict(self):
        """Return a serializable representation of the order item"""
        return {
            "id": self.id,
            "order_id": self.order_id,
            "product_id": self.product_id,
            "quantity": self.quantity,
            "price_at_time": self.price_at_time,
            "product_name": self.product_name,
            "product_image": self.product_image,
            "subtotal": self.price_at_time * self.quantity,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }