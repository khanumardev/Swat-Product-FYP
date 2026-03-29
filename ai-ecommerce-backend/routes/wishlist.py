from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.wishlist import Wishlist
from models.product import Product
from models.cart import Cart
from utils.jwt_helper import login_required


wishlist_bp = Blueprint("wishlist", __name__, url_prefix="/api/wishlist")


@wishlist_bp.route("/", methods=["GET"])
@login_required
def get_wishlist(current_user_id):
    """Get all wishlist items for the authenticated user."""
    items = Wishlist.query.filter_by(user_id=current_user_id).order_by(Wishlist.created_at.desc()).all()
    return jsonify({"items": [item.to_dict() for item in items]}), 200


@wishlist_bp.route("/", methods=["POST"])
@login_required
def add_to_wishlist(current_user_id):
    """Add a product to wishlist."""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    try:
        product_id = int(data.get("product_id"))
    except (TypeError, ValueError):
        return jsonify({"error": "Valid product_id is required."}), 400

    # Check if product exists
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404

    # Check if already in wishlist
    existing = Wishlist.query.filter_by(user_id=current_user_id, product_id=product_id).first()
    if existing:
        return jsonify({"error": "Product already in wishlist."}), 400

    # Add to wishlist
    wishlist_item = Wishlist(user_id=current_user_id, product_id=product_id)

    try:
        db.session.add(wishlist_item)
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not add to wishlist. Please try again."}), 500

    return jsonify({"item": wishlist_item.to_dict()}), 201


@wishlist_bp.route("/<int:product_id>", methods=["DELETE"])
@login_required
def remove_from_wishlist(current_user_id, product_id):
    """Remove a product from wishlist."""
    wishlist_item = Wishlist.query.filter_by(user_id=current_user_id, product_id=product_id).first()
    if not wishlist_item:
        return jsonify({"error": "Item not found in wishlist."}), 404

    try:
        db.session.delete(wishlist_item)
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not remove from wishlist. Please try again."}), 500

    return jsonify({"message": "Item removed from wishlist."}), 200


@wishlist_bp.route("/move-to-cart/<int:product_id>", methods=["POST"])
@login_required
def move_to_cart(current_user_id, product_id):
    """Move a product from wishlist to cart."""
    # Check if in wishlist
    wishlist_item = Wishlist.query.filter_by(user_id=current_user_id, product_id=product_id).first()
    if not wishlist_item:
        return jsonify({"error": "Item not found in wishlist."}), 404

    # Check if product exists
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404

    # Add to cart
    cart_item = Cart.query.filter_by(user_id=current_user_id, product_id=product_id).first()
    if cart_item:
        cart_item.quantity += 1
    else:
        cart_item = Cart(user_id=current_user_id, product_id=product_id, quantity=1)
        db.session.add(cart_item)

    # Remove from wishlist
    db.session.delete(wishlist_item)

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not move item to cart. Please try again."}), 500

    return jsonify({"message": "Item moved to cart successfully."}), 200