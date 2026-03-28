from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.order import Order, OrderItem
from models.cart import Cart
from utils.jwt_helper import login_required

orders_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


@orders_bp.route("/", methods=["GET"])
@login_required
def get_orders(current_user_id):
    """Get all orders for the authenticated user"""
    orders = Order.query.filter_by(user_id=current_user_id).order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [order.to_dict() for order in orders]}), 200


@orders_bp.route("/<int:order_id>", methods=["GET"])
@login_required
def get_order(current_user_id, order_id):
    """Get a specific order by ID"""
    order = Order.query.filter_by(id=order_id, user_id=current_user_id).first()
    if not order:
        return jsonify({"error": "Order not found."}), 404
    return jsonify({"order": order.to_dict()}), 200


@orders_bp.route("/", methods=["POST"])
@login_required
def create_order(current_user_id):
    """
    Create an order from cart items.
    
    Request body (JSON):
    {
        "payment_method": "cash" | "easypaisa" | "jazzcash",
        "customer_name": "John Doe",
        "customer_email": "john@example.com",
        "customer_phone": "03001234567",
        "customer_address": "123 Main St, City"
    }
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    # Get cart items
    cart_items = Cart.query.filter_by(user_id=current_user_id).all()
    if not cart_items:
        return jsonify({"error": "Cart is empty."}), 400
    
    # Validate required fields
    required_fields = ["payment_method", "customer_name", "customer_email", "customer_phone", "customer_address"]
    for field in required_fields:
        if not data.get(field):
            return jsonify({"error": f"{field} is required."}), 400
    
    payment_method = data.get("payment_method")
    if payment_method not in ["cash", "easypaisa", "jazzcash"]:
        return jsonify({"error": "Invalid payment method."}), 400
    
    # Calculate total amount
    total_amount = 0
    order_items_data = []
    
    for cart_item in cart_items:
        product = cart_item.product
        if not product:
            continue
        
        item_total = product.price * cart_item.quantity
        total_amount += item_total
        
        order_items_data.append({
            "product_id": product.id,
            "quantity": cart_item.quantity,
            "price_at_time": product.price,
            "product_name": product.name,
            "product_image": product.image_url,
        })
    
    # Add shipping if applicable
    shipping = 0 if total_amount > 5000 else 200
    total_amount += shipping
    
    # Create order
    try:
        order = Order(
            user_id=current_user_id,
            total_amount=total_amount,
            payment_method=payment_method,
            customer_name=data.get("customer_name"),
            customer_email=data.get("customer_email"),
            customer_phone=data.get("customer_phone"),
            customer_address=data.get("customer_address"),
            status="pending"
        )
        db.session.add(order)
        db.session.flush()  # Get order ID without committing
        
        # Create order items
        for item_data in order_items_data:
            order_item = OrderItem(
                order_id=order.id,
                product_id=item_data["product_id"],
                quantity=item_data["quantity"],
                price_at_time=item_data["price_at_time"],
                product_name=item_data["product_name"],
                product_image=item_data["product_image"],
            )
            db.session.add(order_item)
        
        # Clear cart after successful order creation
        for cart_item in cart_items:
            db.session.delete(cart_item)
        
        db.session.commit()
        
        return jsonify({
            "order": order.to_dict(),
            "message": "Order created successfully!"
        }), 201
        
    except SQLAlchemyError as e:
        db.session.rollback()
        return jsonify({"error": "Could not create order. Please try again."}), 500


@orders_bp.route("/<int:order_id>/status", methods=["PUT"])
@login_required
def update_order_status(current_user_id, order_id):
    """Update order status (for admin or user to cancel)"""
    order = Order.query.filter_by(id=order_id, user_id=current_user_id).first()
    if not order:
        return jsonify({"error": "Order not found."}), 404
    
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    new_status = data.get("status")
    if new_status not in ["pending", "processing", "completed", "cancelled"]:
        return jsonify({"error": "Invalid status."}), 400
    
    # Only allow cancellation for users, other statuses might be admin-only
    if new_status == "cancelled" and order.status not in ["pending", "processing"]:
        return jsonify({"error": "Order cannot be cancelled at this stage."}), 400
    
    order.status = new_status
    db.session.commit()
    
    return jsonify({
        "order": order.to_dict(),
        "message": "Order status updated."
    }), 200