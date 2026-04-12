import jwt
from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import request, jsonify, current_app
from models.user import User


def create_jwt_token(user_id: int, email: str, remember_me: bool = False) -> str:
    if remember_me:
        expiry_hours = current_app.config.get("JWT_REMEMBER_ME_HOURS", 720)
    else:
        expiry_hours = current_app.config.get("JWT_EXPIRY_HOURS", 24)
    
    payload = {
        "user_id": user_id,
        "email": email,
        "iat": datetime.now(tz=timezone.utc),
        "exp": datetime.now(tz=timezone.utc) + timedelta(hours=expiry_hours),
    }
    return jwt.encode(
        payload,
        current_app.config["JWT_SECRET_KEY"],
        algorithm="HS256",
    )


def verify_jwt_token(token: str) -> dict:

    return jwt.decode(
        token,
        current_app.config["JWT_SECRET_KEY"],
        algorithms=["HS256"],
    )

def generate_token(user_id: int, email: str) -> str:

    return create_jwt_token(user_id=user_id, email=email)


def decode_token(token: str) -> dict:

    return verify_jwt_token(token)


def login_required(f):

    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")

        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authorization header missing or malformed."}), 401

        token = auth_header.split(" ", 1)[1]

        try:
            payload = verify_jwt_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token."}), 401

        return f(current_user_id=payload["user_id"], *args, **kwargs)

    return decorated


def admin_required(f):

    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")

        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authorization header missing or malformed."}), 401

        token = auth_header.split(" ", 1)[1]

        try:
            payload = verify_jwt_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token."}), 401

        user = User.query.get(payload["user_id"])
        if not user:
            return jsonify({"error": "User not found."}), 401

        if not getattr(user, "is_admin", False):
            return jsonify({"error": "Admin access required."}), 403

        return f(current_user_id=payload["user_id"], *args, **kwargs)

    return decorated
