from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.order import Order, OrderItem
from models.cart import Cart
from utils.jwt_helper import login_required, admin_required
from services.email_service import send_order_status_email

orders_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


@orders_bp.route("/", methods=["GET"])
@login_required
def get_orders(current_user_id):
    """Get all orders for the authenticated user"""
    orders = Order.query.filter_by(user_id=current_user_id).order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [order.to_dict() for order in orders]}), 200


@orders_bp.route("/admin/all", methods=["GET"])
@admin_required
def get_all_orders(current_user_id):
    """Get all orders for admin (with optional status filter)"""
    status_filter = request.args.get("status")
    
    query = Order.query.order_by(Order.created_at.desc())
    
    if status_filter and status_filter in ["pending", "processing", "completed", "cancelled"]:
        query = query.filter_by(status=status_filter)
    
    orders = query.all()
    return jsonify({"orders": [order.to_dict() for order in orders]}), 200


@orders_bp.route("/admin/<int:order_id>/status", methods=["PUT"])
@admin_required
def update_order_status_admin(current_user_id, order_id):
    """Admin endpoint to update order status"""
    order = Order.query.get(order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    new_status = data.get("status")
    if new_status not in ["pending", "processing", "completed", "cancelled"]:
        return jsonify({"error": "Invalid status. Must be one of: pending, processing, completed, cancelled."}), 400
    
    old_status = order.status
    
    if old_status == "completed" and new_status != "cancelled":
        return jsonify({"error": "Completed orders cannot be changed."}), 400
    
    order.status = new_status
    db.session.commit()
    
    try:
        send_order_status_email(order, order.customer_email, order.customer_name, old_status, new_status)
    except Exception as e:
        print(f"❌ Email failed: {e}")
    
    return jsonify({
        "order": order.to_dict(),
        "message": f"Order status updated from {old_status} to {new_status}."
    }), 200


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
    Properly manages stock reduction with correct session handling.
    """
    print("\n" + "="*60)
    print("🔵🔵🔵 ORDER CREATION STARTED 🔵🔵🔵")
    print("="*60)
    
    data = request.get_json(silent=True)
    if not data:
        print("❌ No JSON data received")
        return jsonify({"error": "Request body must be JSON."}), 400
    
    print(f"📦 User ID: {current_user_id}")
    print(f"📝 Received data: {data}")
    
    # FIX: Get cart items with eager loading to avoid lazy loading issues
    # Use joinedload or explicit query to ensure product relationship is loaded
    cart_items = Cart.query.filter_by(user_id=current_user_id).all()
    print(f"🛒 Cart items found: {len(cart_items)}")
    
    if not cart_items:
        print("❌ Cart is empty")
        return jsonify({"error": "Cart is empty."}), 400
    
    # FIX: Pre-load and store cart data to avoid session issues later
    cart_data = []
    for idx, item in enumerate(cart_items):
        product = item.product  # Load product while session is fresh
        if product:
            cart_data.append({
                "product_id": product.id,
                "quantity": item.quantity,
                "price": product.price,
                "name": product.name,
                "image_url": product.image_url,
            })
            print(f"   Item {idx+1}: {product.name} - Qty: {item.quantity} - Stock: {product.stock}")
        else:
            print(f"   ⚠️  Item {idx+1}: Product not found (may be deleted)")
    
    if not cart_data:
        print("❌ No valid products in cart")
        return jsonify({"error": "No valid products in cart."}), 400
    
    # Validate required fields
    required_fields = ["payment_method", "customer_name", "customer_email", "customer_phone", "customer_address"]
    for field in required_fields:
        if not data.get(field):
            print(f"❌ Missing field: {field}")
            return jsonify({"error": f"{field} is required."}), 400
    
    payment_method = data.get("payment_method")
    if payment_method not in ["cash", "easypaisa", "jazzcash"]:
        print(f"❌ Invalid payment method: {payment_method}")
        return jsonify({"error": "Invalid payment method."}), 400
    
    # Calculate total amount using pre-loaded cart data
    total_amount = 0
    
    print("\n📊 Calculating order totals...")
    for item in cart_data:
        item_total = item["price"] * item["quantity"]
        total_amount += item_total
        print(f"   {item['name']}: {item['quantity']} x Rs.{item['price']} = Rs.{item_total}")
    
    # Add shipping if applicable
    shipping = 0 if total_amount > 5000 else 200
    total_amount += shipping
    print(f"\n💰 Subtotal: Rs.{total_amount - shipping}")
    print(f"🚚 Shipping: Rs.{shipping}")
    print(f"💵 Total: Rs.{total_amount}")
    
    try:
        print("\n📝 Creating order in database...")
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
        db.session.flush()
        print(f"✅ Order created with ID: {order.id}, Number: {order.order_number}")
        
        # Create order items using pre-loaded cart data
        print("📝 Creating order items...")
        for item in cart_data:
            order_item = OrderItem(
                order_id=order.id,
                product_id=item["product_id"],
                quantity=item["quantity"],
                price_at_time=item["price"],
                product_name=item["name"],
                product_image=item["image_url"],
            )
            db.session.add(order_item)
        print(f"✅ {len(cart_data)} order items created")
        
        # ========== REDUCE STOCK FOR EACH PRODUCT (FIX) ==========
        # FIX: Query products fresh from database to ensure they are in current session
        print("\n🔄 REDUCING STOCK...")
        from models.product import Product  # Import at function level if not already imported at top
        
        stock_updates = {}
        for item in cart_data:
            # Re-query product from database to ensure it's tracked in current session
            product = Product.query.get(item["product_id"])
            if product:
                old_stock = product.stock
                product.stock -= item["quantity"]
                if product.stock < 0:
                    product.stock = 0
                print(f"   {product.name}: {old_stock} → {product.stock} (reduced by {item['quantity']})")
                stock_updates[item["product_id"]] = product.stock
                # Mark product for update in session
                db.session.add(product)
            else:
                print(f"   ⚠️  Product ID {item['product_id']} not found for stock update")
        
        if not stock_updates:
            raise ValueError("No products were updated for stock reduction")
        
        print(f"✅ Stock reduced for {len(stock_updates)} products")
        # ========== END OF STOCK REDUCTION ==========
        
        # Clear cart after successful order creation
        print("\n🗑️ Clearing cart...")
        for cart_item in cart_items:
            db.session.delete(cart_item)
        print("✅ Cart cleared")
        
        # Single commit for all changes
        db.session.commit()
        print("\n" + "="*60)
        print("✅✅✅ ORDER COMPLETED SUCCESSFULLY! ✅✅✅")
        print(f"📊 Stock updates: {stock_updates}")
        print("="*60 + "\n")
        
        # Send confirmation email (don't fail if email fails)
        try:
            send_order_status_email(order, order.customer_email, order.customer_name, None, "pending")
            print("📧 Confirmation email sent")
        except Exception as e:
            print(f"❌ Email failed (non-critical): {e}")
        
        return jsonify({
            "order": order.to_dict(),
            "message": "Order created successfully!"
        }), 201
        
    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"\n❌❌❌ DATABASE ERROR: {e} ❌❌❌")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Could not create order. Please try again."}), 500
    except Exception as e:
        db.session.rollback()
        print(f"\n❌❌❌ UNEXPECTED ERROR: {e} ❌❌❌")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "An unexpected error occurred. Please try again."}), 500


@orders_bp.route("/<int:order_id>/status", methods=["PUT"])
@login_required
def update_order_status(current_user_id, order_id):
    """Update order status (for user to cancel)"""
    order = Order.query.filter_by(id=order_id, user_id=current_user_id).first()
    if not order:
        return jsonify({"error": "Order not found."}), 404
    
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    new_status = data.get("status")
    if new_status not in ["pending", "processing", "completed", "cancelled"]:
        return jsonify({"error": "Invalid status."}), 400
    
    if new_status == "cancelled" and order.status not in ["pending", "processing"]:
        return jsonify({"error": "Order cannot be cancelled at this stage."}), 400
    
    order.status = new_status
    db.session.commit()
    
    print(f"📦 Order {order.order_number} status updated to {new_status} by user {current_user_id}")
    
    return jsonify({
        "order": order.to_dict(),
        "message": "Order status updated."
    }), 200