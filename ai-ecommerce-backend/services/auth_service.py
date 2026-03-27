from models.user import User
from extensions import db
from utils.password import hash_password, verify_password
from utils.jwt_helper import create_jwt_token
from google.oauth2 import id_token as google_id_token
from google.auth.transport import requests as google_requests
from sqlalchemy.exc import IntegrityError, SQLAlchemyError


def register_user(username: str, email: str, password: str) -> dict:
    """
    Register a new user with email + password.
    Returns a dict with token and user info, or raises ValueError on failure.
    """
    username = (username or "").strip()
    email = (email or "").strip().lower()
    password = (password or "").strip()

    if not username:
        raise ValueError("Username is required.")
    if not email:
        raise ValueError("Email is required.")
    if not password:
        raise ValueError("Password is required.")
    if len(password) < 6:
        raise ValueError("Password must be at least 6 characters.")

    # Check for existing user
    existing = User.query.filter_by(email=email).first()
    if existing:
        raise ValueError("An account with this email already exists.")

    # Hash and store
    hashed_pw = hash_password(password)
    user = User(
        username=username,
        email=email,
        password=hashed_pw,
        is_google_user=False,
    )
    try:
        db.session.add(user)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise ValueError("An account with this email already exists.")
    except SQLAlchemyError:
        db.session.rollback()
        raise ValueError("Could not create account. Please try again.")

    token = create_jwt_token(user.id, user.email)
    return {"token": token, "user": user.to_dict()}


def login_user(email: str, password: str) -> dict:
    """
    Authenticate a regular email/password user.
    Returns token + user info or raises ValueError.
    """
    email = (email or "").strip().lower()
    password = (password or "").strip()
    if not email or not password:
        raise ValueError("Email and password are required.")

    user = User.query.filter_by(email=email).first()

    if not user:
        raise ValueError("No account found with this email.")

    if user.is_google_user:
        raise ValueError("This account was registered with Google. Please use Google Sign-In.")

    if not verify_password(password, user.password):
        raise ValueError("Incorrect password.")

    token = create_jwt_token(user.id, user.email)
    return {"token": token, "user": user.to_dict()}


def google_login(id_token_str: str, client_id: str) -> dict:
    """
    Verify a Google ID token (sent from frontend after Google Sign-In),
    then log in or auto-register the user.

    The frontend sends the credential (id_token) from Google's OAuth popup.
    We verify it using google-auth (signature + expiry + audience).
    """
    id_token_str = (id_token_str or "").strip()
    client_id = (client_id or "").strip()
    if not id_token_str:
        raise ValueError("Google credential token is required.")
    if not client_id:
        raise ValueError("Google OAuth is not configured on the server.")

    # ---------------------------------------------------------------------
    # TESTING ONLY: Mock Google login shortcut
    #
    # If you send credential == "mock_google_token_for_testing" from the
    # frontend, the backend will bypass real Google verification and return
    # a normal JWT + user object.
    #
    # Remove this block before production deployment.
    # ---------------------------------------------------------------------
    if id_token_str == "mock_google_token_for_testing":
        email = "mockgoogle@example.com"
        username = "Mock Google User"
        google_id = "mock_google_id_for_testing"

        user = User.query.filter_by(email=email).first()
        if user:
            if not user.google_id:
                user.google_id = google_id
            user.is_google_user = True
            user.password = None
            try:
                db.session.commit()
            except SQLAlchemyError:
                db.session.rollback()
                raise ValueError("Could not complete mock Google login. Please try again.")
        else:
            user = User(
                username=username,
                email=email,
                password=None,
                is_google_user=True,
                google_id=google_id,
            )
            try:
                db.session.add(user)
                db.session.commit()
            except SQLAlchemyError:
                db.session.rollback()
                raise ValueError("Could not complete mock Google login. Please try again.")

        token = create_jwt_token(user.id, user.email)
        return {"token": token, "user": user.to_dict()}

    try:
        google_data = google_id_token.verify_oauth2_token(
            id_token_str,
            google_requests.Request(),
            audience=client_id,
        )
    except Exception:
        raise ValueError("Invalid Google token. Could not verify with Google.")

    google_id = google_data.get("sub")
    email = (google_data.get("email") or "").strip().lower()
    name = (google_data.get("name") or "").strip()
    if not name and email and "@" in email:
        name = email.split("@", 1)[0]

    if not email or not google_id:
        raise ValueError("Google token did not return required user info.")

    # Check if user already exists
    user = User.query.filter_by(email=email).first()

    if user:
        # Link Google identity to existing user if not linked.
        if user.google_id and user.google_id != google_id:
            raise ValueError("This email is already linked to a different Google account.")

        if not user.google_id:
            user.google_id = google_id

        # Only mark as Google user if it has no password (pure Google account)
        if not user.password:
            user.is_google_user = True

        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            raise ValueError("Google account is already linked to another user.")
        except SQLAlchemyError:
            db.session.rollback()
            raise ValueError("Could not complete Google login. Please try again.")
    else:
        # Create new user from Google account
        user = User(
            username=name,
            email=email,
            password=None,
            is_google_user=True,
            google_id=google_id,
        )
        try:
            db.session.add(user)
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            raise ValueError("An account with this email already exists.")
        except SQLAlchemyError:
            db.session.rollback()
            raise ValueError("Could not complete Google login. Please try again.")

    token = create_jwt_token(user.id, user.email)
    return {"token": token, "user": user.to_dict()}
