from flask import Blueprint, request, jsonify, current_app
from services.auth_service import register_user, login_user, google_login
from utils.jwt_helper import login_required, create_jwt_token
from models.user import User
from utils.password import verify_password, hash_password
from extensions import db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


# POST /api/auth/register
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()

    if not username:
        return jsonify({"error": "Username is required."}), 400
    if not email:
        return jsonify({"error": "Email is required."}), 400
    if not password:
        return jsonify({"error": "Password is required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    try:
        result = register_user(username, email, password)
        return jsonify(result), 201
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


# POST /api/auth/login
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    identifier = (data.get("identifier") or data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()
    remember_me = data.get("remember_me", False)
    print(f"🔐 Login - remember_me received: {remember_me}")
    if not identifier or not password:
        return jsonify({"error": "Email/Username and password are required."}), 400

    user = User.query.filter_by(email=identifier).first()
    
    if not user:
        user = User.query.filter_by(username=identifier).first()
    
    if not user:
        return jsonify({"error": "Invalid credentials."}), 401

    if not verify_password(password, user.password):
        return jsonify({"error": "Invalid credentials."}), 401

    token = create_jwt_token(user.id, user.email, remember_me)
    print(f"🕐 Token created with remember_me={remember_me}")

    return jsonify({
        "token": token,
        "user": user.to_dict()
    }), 200


# POST /api/auth/check-email
@auth_bp.route("/check-email", methods=["POST"])
def check_email():
    data = request.get_json(silent=True)
    
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    email = (data.get("email") or "").strip().lower()
    
    if not email:
        return jsonify({"error": "Email is required."}), 400
    
    user = User.query.filter_by(email=email).first()
    
    return jsonify({"exists": user is not None}), 200

# POST /api/auth/forgot-password
@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.get_json(silent=True)
    
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    email = (data.get("email") or "").strip().lower()
    new_password = (data.get("new_password") or "").strip()
    
    if not email:
        return jsonify({"error": "Email is required."}), 400
    
    if not new_password:
        return jsonify({"error": "New password is required."}), 400
    
    if len(new_password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    
    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"error": "Email not found."}), 404
    
    user.password = hash_password(new_password)
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Could not reset password. Please try again."}), 500
    
    return jsonify({"message": "Password reset successfully. You can now login with your new password."}), 200


# POST /api/auth/google-login
@auth_bp.route("/google-login", methods=["POST"])
def google_login_route():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    credential = data.get("credential", "").strip()

    if not credential:
        return jsonify({"error": "Google credential token is required."}), 400

    client_id = current_app.config.get("GOOGLE_CLIENT_ID", "")
    if not client_id:
        return jsonify({"error": "Google OAuth is not configured on the server."}), 500

    try:
        result = google_login(credential, client_id)
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 401


# GET /api/auth/me
@auth_bp.route("/me", methods=["GET"])
@login_required
def get_current_user(current_user_id):
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify({"user": user.to_dict()}), 200