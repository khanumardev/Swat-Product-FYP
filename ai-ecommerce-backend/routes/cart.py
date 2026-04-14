from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError
from services.interaction_service import track_interaction, remove_interaction
from extensions import db
from models.cart import Cart
from models.product import Product
from utils.jwt_helper import login_required


cart_bp = Blueprint("cart", __name__, url_prefix="/api/cart")


@cart_bp.route("/", methods=["GET"])
@login_required
def list_cart(current_user_id):
    """All cart lines for the authenticated user, newest first."""
    items = (
        Cart.query.filter_by(user_id=current_user_id)
        .order_by(Cart.updated_at.desc())
        .all()
    )
    return jsonify({"items": [i.to_dict() for i in items]}), 200


@cart_bp.route("/", methods=["POST"])
@login_required
def add_to_cart(current_user_id):
    """Add product to cart or increase quantity if already present."""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    try:
        product_id = int(data.get("product_id"))
    except (TypeError, ValueError):
        return jsonify({"error": "Valid product_id is required."}), 400

    try:
        quantity = int(data.get("quantity", 1))
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity must be an integer."}), 400

    if quantity < 1:
        return jsonify({"error": "Quantity must be at least 1."}), 400

    # Check if product exists
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404
    
    # ========== CHECK STOCK AVAILABILITY ==========
    if product.stock < quantity:
        return jsonify({"error": f"Only {product.stock} items available in stock."}), 400
    # ========== END OF STOCK CHECK ==========

    line = Cart.query.filter_by(user_id=current_user_id, product_id=product_id).first()
    if line:
        # Check if new total quantity exceeds stock
        new_total = line.quantity + quantity
        if product.stock < new_total:
            return jsonify({"error": f"Cannot add {quantity} more. Only {product.stock - line.quantity} available."}), 400
        line.quantity = new_total
    else:
        line = Cart(user_id=current_user_id, product_id=product_id, quantity=quantity)
        db.session.add(line)

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not update cart. Please try again."}), 500

    return jsonify({"item": line.to_dict()}), 201


@cart_bp.route("/<int:cart_id>", methods=["PUT"])
@login_required
def update_cart_item(cart_id, current_user_id):
    """Update quantity for a cart line (minimum 1)."""
    line = Cart.query.filter_by(id=cart_id, user_id=current_user_id).first()
    if not line:
        return jsonify({"error": "Cart item not found."}), 404

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    try:
        new_qty = int(data.get("quantity"))
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity must be an integer."}), 400

    if new_qty < 1:
        return jsonify({"error": "Quantity must be at least 1. Use remove to delete an item."}), 400

    # ========== CHECK STOCK WHEN UPDATING QUANTITY ==========
    product = line.product
    if product and product.stock < new_qty:
        return jsonify({"error": f"Only {product.stock} items available in stock."}), 400
    # ========== END OF STOCK CHECK ==========

    line.quantity = new_qty

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not update cart item."}), 500

    return jsonify({"item": line.to_dict()}), 200


@cart_bp.route("/<int:cart_id>", methods=["DELETE"])
@login_required
def delete_cart_item(cart_id, current_user_id):
    """Remove a line from the cart."""
    line = Cart.query.filter_by(id=cart_id, user_id=current_user_id).first()
    if not line:
        return jsonify({"error": "Cart item not found."}), 404

    try:
        db.session.delete(line)
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not remove cart item."}), 500

    return jsonify({"message": "Item removed from cart."}), 200