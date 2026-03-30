from flask import Blueprint, request, jsonify
from extensions import db
from models.user import User
from utils.jwt_helper import admin_required
from utils.password import hash_password, verify_password

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

@admin_bp.route("/settings", methods=["GET"])
@admin_required
def get_settings(current_user_id):
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "Admin not found."}), 404
    return jsonify({
        "username": user.username,
        "email": user.email
    }), 200

@admin_bp.route("/settings", methods=["PUT"])
@admin_required
def update_settings(current_user_id):
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "Admin not found."}), 404
    
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    
    if not username:
        return jsonify({"error": "Username is required."}), 400
    
    # Update username
    user.username = username
    
    # Update email only if provided (optional)
    email = data.get("email", "").strip()
    if email:
        existing_user = User.query.filter_by(email=email).first()
        if existing_user and existing_user.id != current_user_id:
            return jsonify({"error": "Email is already in use by another account."}), 400
        user.email = email
    
    db.session.commit()
    
    # Return updated user data
    return jsonify({
        "message": "Profile updated successfully.",
        "user": {
            "username": user.username,
            "email": user.email
        }
    }), 200

@admin_bp.route("/change-password", methods=["PUT"])
@admin_required
def change_password(current_user_id):
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "Admin not found."}), 404

    data = request.get_json() or {}
    current_password = data.get("current_password") or data.get("currentPassword", "")
    new_password = data.get("new_password") or data.get("newPassword", "")

    if not current_password or not new_password:
        return jsonify({"error": "Current and new passwords are required."}), 400

    if len(new_password) < 6:
        return jsonify({"error": "New password must be at least 6 characters long."}), 400

    if not verify_password(current_password, user.password):
        return jsonify({"error": "Incorrect current password."}), 401
    
    user.password = hash_password(new_password)
    db.session.commit()

    return jsonify({"message": "Password changed successfully. Please login again."}), 200