from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.user import User
from utils.jwt_helper import login_required
from utils.password import hash_password, verify_password  # Fixed import


user_bp = Blueprint("user", __name__, url_prefix="/api/user")


@user_bp.route("/profile", methods=["GET"])
@login_required
def get_profile(current_user_id):
    """Get the authenticated user's profile."""
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    return jsonify({"user": user.to_dict()}), 200


@user_bp.route("/profile", methods=["PUT"])
@login_required
def update_profile(current_user_id):
    """Update the authenticated user's profile."""
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    # Update username if provided
    if "username" in data:
        username = data.get("username", "").strip()
        if username:
            user.username = username
        else:
            return jsonify({"error": "Username cannot be empty."}), 400

    # Update email if provided (check uniqueness)
    if "email" in data:
        email = data.get("email", "").strip().lower()
        if not email:
            return jsonify({"error": "Email cannot be empty."}), 400

        # Check if email already taken by another user
        existing_user = User.query.filter_by(email=email).first()
        if existing_user and existing_user.id != current_user_id:
            return jsonify({"error": "Email already in use."}), 400

        user.email = email

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not update profile. Please try again."}), 500

    return jsonify({"user": user.to_dict(), "message": "Profile updated successfully."}), 200


@user_bp.route("/change-password", methods=["PUT"])
@login_required
def change_password(current_user_id):
    """Change the authenticated user's password."""
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    # Google users don't have passwords
    if user.is_google_user:
        return jsonify({"error": "Google users cannot change password. Use Google login."}), 400

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    current_password = data.get("current_password", "").strip()
    new_password = data.get("new_password", "").strip()
    confirm_password = data.get("confirm_password", "").strip()

    # Validate inputs
    if not current_password or not new_password or not confirm_password:
        return jsonify({"error": "All password fields are required."}), 400

    if new_password != confirm_password:
        return jsonify({"error": "New passwords do not match."}), 400

    if len(new_password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    # Verify current password (using verify_password)
    if not verify_password(current_password, user.password):
        return jsonify({"error": "Current password is incorrect."}), 401

    # Update password
    user.password = hash_password(new_password)

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({"error": "Could not change password. Please try again."}), 500

    return jsonify({"message": "Password changed successfully."}), 200