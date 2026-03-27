from datetime import datetime
from extensions import db


class User(db.Model):
    """User model — supports both email/password and Google OAuth users."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=True)   # NULL for Google users
    is_google_user = db.Column(db.Boolean, default=False)
    google_id = db.Column(db.String(200), nullable=True, unique=True)
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        """Return a safe, serializable representation of the user (no password)."""
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "is_google_user": self.is_google_user,
            "is_admin": self.is_admin,
            "created_at": self.created_at.isoformat(),
        }

    def __repr__(self):
        return f"<User {self.email}>"
