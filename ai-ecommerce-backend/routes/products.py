from flask import Blueprint, request, jsonify
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.product import Product
from utils.jwt_helper import admin_required


products_bp = Blueprint("products", __name__, url_prefix="/api/products")


def _parse_bool(val):
    if isinstance(val, bool):
        return val
    if val is None:
        return False
    if isinstance(val, (int, float)):
        return bool(val)
    s = str(val).strip().lower()
    return s in {"1", "true", "yes", "y", "on"}


@products_bp.route("/", methods=["GET"])
def get_products():
    """Public: return products, optionally filtered by category and/or purpose (query params)."""
    category = (request.args.get("category") or "").strip()
    purpose = (request.args.get("purpose") or "").strip()

    query = Product.query

    if category:
        query = query.filter(func.lower(Product.category) == category.lower())

    if purpose:
        # Supports comma-separated purposes in DB (e.g. "Office Work, Student")
        query = query.filter(
            Product.purpose.isnot(None),
            Product.purpose.ilike(f"%{purpose}%"),
        )

    products = query.order_by(Product.created_at.desc()).all()
    return jsonify({"products": [p.to_dict() for p in products]}), 200


@products_bp.route("/<int:product_id>", methods=["GET"])
def get_product(product_id):
    """Public: return one product by id."""
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404
    return jsonify({"product": product.to_dict()}), 200


@products_bp.route("/", methods=["POST"])
@admin_required
def create_product(current_user_id):
    """Admin: create a product."""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    name = (data.get("name") or "").strip()
    category = (data.get("category") or "").strip()
    description = (data.get("description") or "").strip() or None
    image_url = (data.get("image_url") or "").strip() or None
    purpose = (data.get("purpose") or "").strip() or None

    if not name:
        return jsonify({"error": "Product name is required."}), 400
    if not category:
        return jsonify({"error": "Category is required."}), 400

    try:
        price = float(data.get("price"))
    except (TypeError, ValueError):
        return jsonify({"error": "Valid price is required."}), 400
    if price < 0:
        return jsonify({"error": "Price must be >= 0."}), 400

    try:
        stock = int(data.get("stock", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Stock must be an integer."}), 400
    if stock < 0:
        return jsonify({"error": "Stock must be >= 0."}), 400

    featured = _parse_bool(data.get("featured", False))

    product = Product(
        name=name,
        category=category,
        description=description,
        price=price,
        image_url=image_url,
        purpose=purpose,
        stock=stock,
        featured=featured,
    )

    try:
        db.session.add(product)
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not create product. Please try again."}), 500

    return jsonify({"product": product.to_dict()}), 201


@products_bp.route("/<int:product_id>", methods=["PUT"])
@admin_required
def update_product(product_id, current_user_id):
    """Admin: update a product."""
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    if "name" in data:
        name = (data.get("name") or "").strip()
        if not name:
            return jsonify({"error": "Product name cannot be empty."}), 400
        product.name = name

    if "category" in data:
        category = (data.get("category") or "").strip()
        if not category:
            return jsonify({"error": "Category cannot be empty."}), 400
        product.category = category

    if "description" in data:
        product.description = (data.get("description") or "").strip() or None

    if "image_url" in data:
        product.image_url = (data.get("image_url") or "").strip() or None

    if "purpose" in data:
        product.purpose = (data.get("purpose") or "").strip() or None

    if "price" in data:
        try:
            price = float(data.get("price"))
        except (TypeError, ValueError):
            return jsonify({"error": "Valid price is required."}), 400
        if price < 0:
            return jsonify({"error": "Price must be >= 0."}), 400
        product.price = price

    if "stock" in data:
        try:
            stock = int(data.get("stock"))
        except (TypeError, ValueError):
            return jsonify({"error": "Stock must be an integer."}), 400
        if stock < 0:
            return jsonify({"error": "Stock must be >= 0."}), 400
        product.stock = stock

    if "featured" in data:
        product.featured = _parse_bool(data.get("featured"))

    # NEW: Handle complete_setup_items (related products for "Complete Your Setup")
    if "complete_setup_items" in data:
        complete_setup_items = data.get("complete_setup_items")
        if isinstance(complete_setup_items, list):
            product.complete_setup_items = complete_setup_items
        else:
            return jsonify({"error": "complete_setup_items must be a list."}), 400

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not update product. Please try again."}), 500

    return jsonify({"product": product.to_dict()}), 200


@products_bp.route("/<int:product_id>", methods=["DELETE"])
@admin_required
def delete_product(product_id, current_user_id):
    """Admin: delete a product."""
    product = Product.query.get(product_id)
    if not product:
        return jsonify({"error": "Product not found."}), 404

    try:
        # First, delete any references in cart_items
        from models.cart import Cart
        Cart.query.filter_by(product_id=product_id).delete()
        
        # Delete any references in wishlist_items
        from models.wishlist import Wishlist
        Wishlist.query.filter_by(product_id=product_id).delete()
        
        # Delete any references in order_items
        from models.order import OrderItem
        OrderItem.query.filter_by(product_id=product_id).delete()
        
        # Delete any references in complete_setup_items (JSON field)
        # Find all products that have this product in their complete_setup_items
        products_with_setup = Product.query.filter(
            Product.complete_setup_items.isnot(None)
        ).all()
        
        for p in products_with_setup:
            if p.complete_setup_items:
                # Filter out the product being deleted
                original_items = p.complete_setup_items
                filtered_items = [item for item in original_items if item.get('id') != product_id]
                if len(filtered_items) != len(original_items):
                    p.complete_setup_items = filtered_items
        
        # Now delete the product
        db.session.delete(product)
        db.session.commit()
        
    except Exception as e:
        db.session.rollback()
        print(f"Delete error: {str(e)}")
        return jsonify({"error": "Could not delete product. Please try again."}), 500

    return jsonify({"message": "Product deleted successfully."}), 200