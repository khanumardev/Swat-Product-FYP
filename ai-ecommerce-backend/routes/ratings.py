from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import func

from extensions import db
from models.rating import Rating
from models.product import Product
from utils.jwt_helper import login_required

ratings_bp = Blueprint("ratings", __name__, url_prefix="/api/ratings")


@ratings_bp.route("/product/<int:product_id>", methods=["GET"])
def get_product_rating_stats(product_id):
    """Get rating statistics for a product (public endpoint)"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return jsonify({"error": "Product not found."}), 404

        # Get all ratings for the product
        all_ratings = Rating.query.filter_by(product_id=product_id).all()

        thumbs_up = sum(1 for r in all_ratings if r.vote == 1)
        thumbs_down = sum(1 for r in all_ratings if r.vote == -1)
        total_votes = thumbs_up + thumbs_down

        # Calculate star rating based on positive ratio
        if total_votes > 0:
            positive_ratio = thumbs_up / total_votes
            star_rating = positive_ratio * 5
        else:
            positive_ratio = 0
            star_rating = 0

        return jsonify({
            "thumbs_up": thumbs_up,
            "thumbs_down": thumbs_down,
            "total_votes": total_votes,
            "positive_ratio": round(positive_ratio, 2),
            "star_rating": round(star_rating, 1)
        }), 200

    except Exception as e:
        print(f"❌ Error fetching rating stats: {e}")
        return jsonify({"error": "Could not fetch rating stats."}), 500


@ratings_bp.route("/product/<int:product_id>/user", methods=["GET"])
@login_required
def get_user_product_rating(current_user_id, product_id):
    """Get current user's vote on a product (login required)"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return jsonify({"error": "Product not found."}), 404

        user_rating = Rating.query.filter_by(
            user_id=current_user_id,
            product_id=product_id
        ).first()

        if user_rating:
            return jsonify({
                "has_voted": True,
                "vote": user_rating.vote
            }), 200
        else:
            return jsonify({
                "has_voted": False,
                "vote": None
            }), 200

    except Exception as e:
        print(f"❌ Error fetching user rating: {e}")
        return jsonify({"error": "Could not fetch your rating."}), 500


@ratings_bp.route("/product/<int:product_id>", methods=["POST"])
@login_required
def rate_product(current_user_id, product_id):
    """Add or update user's rating on a product (login required)"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return jsonify({"error": "Product not found."}), 404

        data = request.get_json(silent=True)
        if not data:
            return jsonify({"error": "Request body must be JSON."}), 400

        vote = data.get("vote")
        if vote not in [1, -1]:
            return jsonify({"error": "Vote must be 1 (thumbs up) or -1 (thumbs down)."}), 400

        # Check if user already voted
        existing_rating = Rating.query.filter_by(
            user_id=current_user_id,
            product_id=product_id
        ).first()

        if existing_rating:
            # Update existing vote
            existing_rating.vote = vote
            db.session.commit()
            print(f"✅ Rating updated: User {current_user_id} on Product {product_id} - Vote: {vote}")
            action = "updated"
        else:
            # Create new vote
            rating = Rating(
                user_id=current_user_id,
                product_id=product_id,
                vote=vote
            )
            db.session.add(rating)
            db.session.commit()
            print(f"✅ Rating created: User {current_user_id} on Product {product_id} - Vote: {vote}")
            action = "created"

        # Get updated stats
        all_ratings = Rating.query.filter_by(product_id=product_id).all()
        thumbs_up = sum(1 for r in all_ratings if r.vote == 1)
        thumbs_down = sum(1 for r in all_ratings if r.vote == -1)
        total_votes = thumbs_up + thumbs_down

        if total_votes > 0:
            positive_ratio = thumbs_up / total_votes
            star_rating = positive_ratio * 5
        else:
            positive_ratio = 0
            star_rating = 0

        return jsonify({
            "action": action,
            "message": f"Rating {action} successfully!",
            "stats": {
                "thumbs_up": thumbs_up,
                "thumbs_down": thumbs_down,
                "total_votes": total_votes,
                "positive_ratio": round(positive_ratio, 2),
                "star_rating": round(star_rating, 1)
            }
        }), 201 if action == "created" else 200

    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"❌ Database error: {e}")
        return jsonify({"error": "Could not save rating. Please try again."}), 500
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating rating: {e}")
        return jsonify({"error": "An unexpected error occurred."}), 500


@ratings_bp.route("/product/<int:product_id>", methods=["DELETE"])
@login_required
def remove_rating(current_user_id, product_id):
    """Remove user's rating from a product"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return jsonify({"error": "Product not found."}), 404

        user_rating = Rating.query.filter_by(
            user_id=current_user_id,
            product_id=product_id
        ).first()

        if not user_rating:
            return jsonify({"error": "You haven't rated this product yet."}), 404

        db.session.delete(user_rating)
        db.session.commit()

        print(f"✅ Rating removed: User {current_user_id} on Product {product_id}")

        # Get updated stats
        all_ratings = Rating.query.filter_by(product_id=product_id).all()
        thumbs_up = sum(1 for r in all_ratings if r.vote == 1)
        thumbs_down = sum(1 for r in all_ratings if r.vote == -1)
        total_votes = thumbs_up + thumbs_down

        if total_votes > 0:
            positive_ratio = thumbs_up / total_votes
            star_rating = positive_ratio * 5
        else:
            positive_ratio = 0
            star_rating = 0

        return jsonify({
            "message": "Rating removed successfully!",
            "stats": {
                "thumbs_up": thumbs_up,
                "thumbs_down": thumbs_down,
                "total_votes": total_votes,
                "positive_ratio": round(positive_ratio, 2),
                "star_rating": round(star_rating, 1)
            }
        }), 200

    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"❌ Database error: {e}")
        return jsonify({"error": "Could not remove rating. Please try again."}), 500
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error removing rating: {e}")
        return jsonify({"error": "An unexpected error occurred."}), 500
