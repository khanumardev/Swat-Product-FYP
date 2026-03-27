from flask import Blueprint, request, jsonify, current_app
from services.auth_service import register_user, login_user, google_login
from utils.jwt_helper import login_required
from models.user import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


# ─────────────────────────────────────────────
# POST /api/auth/register
# ─────────────────────────────────────────────
@auth_bp.route("/register", methods=["POST"])
def register():
    """
    Register a new user.

    Request body (JSON):
        { "username": "...", "email": "...", "password": "..." }

    Returns:
        201 → { token, user }
        400 → { error }
    """
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()

    # Field validation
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


# ─────────────────────────────────────────────
# POST /api/auth/login
# ─────────────────────────────────────────────
@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Log in an existing user.

    Request body (JSON):
        { "email": "...", "password": "..." }

    Returns:
        200 → { token, user }
        400 / 401 → { error }
    """
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400

    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    try:
        result = login_user(email, password)
        return jsonify(result), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 401


# ─────────────────────────────────────────────
# POST /api/auth/google-login
# ─────────────────────────────────────────────
@auth_bp.route("/google-login", methods=["POST"])
def google_login_route():
    """
    Authenticate via Google OAuth 2.0.

    The React frontend uses Google's OAuth popup and sends the returned
    credential (id_token) to this endpoint.

    Request body (JSON):
        { "credential": "<google_id_token>" }

    Returns:
        200 → { token, user }
        400 / 401 → { error }
    """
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


# ─────────────────────────────────────────────
# GET /api/auth/me   (protected route example)
# ─────────────────────────────────────────────
@auth_bp.route("/me", methods=["GET"])
@login_required
def get_current_user(current_user_id):
    """
    Return the currently authenticated user's profile.
    Requires: Authorization: Bearer <token>

    Returns:
        200 → { user }
        401 → { error }
        404 → { error }
    """
    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify({"user": user.to_dict()}), 200
