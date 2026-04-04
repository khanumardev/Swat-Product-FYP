from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.comment import Comment
from models.product import Product
from utils.jwt_helper import login_required, admin_required

comments_bp = Blueprint("comments", __name__, url_prefix="/api/comments")


@comments_bp.route("/product/<int:product_id>", methods=["GET"])
def get_product_comments(product_id):
    """Get all comments for a product (public endpoint - no auth required)"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return jsonify({"error": "Product not found."}), 404

        comments = Comment.query.filter_by(product_id=product_id).order_by(Comment.created_at.desc()).all()
        return jsonify({
            "comments": [comment.to_dict() for comment in comments],
            "total": len(comments)
        }), 200

    except Exception as e:
        print(f"❌ Error fetching comments: {e}")
        return jsonify({"error": "Could not fetch comments."}), 500


@comments_bp.route("/product/<int:product_id>", methods=["POST"])
@login_required
def create_comment(current_user_id, product_id):
    """Add a comment to a product (login required)"""
    try:
        product = Product.query.get(product_id)
        if not product:
            return jsonify({"error": "Product not found."}), 404

        data = request.get_json(silent=True)
        if not data:
            return jsonify({"error": "Request body must be JSON."}), 400

        content = data.get("content", "").strip()
        if not content:
            return jsonify({"error": "Comment content cannot be empty."}), 400

        if len(content) > 5000:
            return jsonify({"error": "Comment is too long (max 5000 characters)."}), 400

        comment = Comment(
            user_id=current_user_id,
            product_id=product_id,
            content=content
        )
        db.session.add(comment)
        db.session.commit()

        print(f"✅ Comment created: ID {comment.id} by User {current_user_id} on Product {product_id}")

        return jsonify({
            "comment": comment.to_dict(),
            "message": "Comment added successfully!"
        }), 201

    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"❌ Database error: {e}")
        return jsonify({"error": "Could not save comment. Please try again."}), 500
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error creating comment: {e}")
        return jsonify({"error": "An unexpected error occurred."}), 500


@comments_bp.route("/<int:comment_id>", methods=["DELETE"])
@login_required
def delete_comment(current_user_id, comment_id):
    """Delete a comment (comment owner or admin only)"""
    try:
        comment = Comment.query.get(comment_id)
        if not comment:
            return jsonify({"error": "Comment not found."}), 404

        # Check if user is comment owner or admin
        from models.user import User
        user = User.query.get(current_user_id)
        is_owner = comment.user_id == current_user_id
        is_admin = user and user.is_admin

        if not (is_owner or is_admin):
            return jsonify({"error": "You don't have permission to delete this comment."}), 403

        product_id = comment.product_id
        db.session.delete(comment)
        db.session.commit()

        print(f"✅ Comment {comment_id} deleted by User {current_user_id}")

        return jsonify({"message": "Comment deleted successfully!"}), 200

    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"❌ Database error: {e}")
        return jsonify({"error": "Could not delete comment. Please try again."}), 500
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error deleting comment: {e}")
        return jsonify({"error": "An unexpected error occurred."}), 500


@comments_bp.route("/<int:comment_id>", methods=["PUT"])
@login_required
def update_comment(current_user_id, comment_id):
    """Update a comment (comment owner only)"""
    try:
        comment = Comment.query.get(comment_id)
        if not comment:
            return jsonify({"error": "Comment not found."}), 404

        if comment.user_id != current_user_id:
            return jsonify({"error": "You can only edit your own comments."}), 403

        data = request.get_json(silent=True)
        if not data:
            return jsonify({"error": "Request body must be JSON."}), 400

        content = data.get("content", "").strip()
        if not content:
            return jsonify({"error": "Comment content cannot be empty."}), 400

        if len(content) > 5000:
            return jsonify({"error": "Comment is too long (max 5000 characters)."}), 400

        comment.content = content
        db.session.commit()

        print(f"✅ Comment {comment_id} updated by User {current_user_id}")

        return jsonify({
            "comment": comment.to_dict(),
            "message": "Comment updated successfully!"
        }), 200

    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"❌ Database error: {e}")
        return jsonify({"error": "Could not update comment. Please try again."}), 500
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error updating comment: {e}")
        return jsonify({"error": "An unexpected error occurred."}), 500
