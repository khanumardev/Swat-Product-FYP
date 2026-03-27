"""
Seed an initial admin user for local development/testing.

Run (from ai-ecommerce-backend/):
  python seed_admin.py
"""

from app import create_app
from extensions import db
from models.user import User
from utils.password import hash_password


def seed_admin():
    username = "admin"
    email = "admin@example.com"
    password = "admin123"

    existing = User.query.filter_by(email=email).first()
    if existing:
        if not existing.is_admin:
            existing.is_admin = True
            db.session.commit()
            print("✅ Updated existing user to admin:", email)
        else:
            print("✅ Admin already exists:", email)
        return

    admin = User(
        username=username,
        email=email,
        password=hash_password(password),
        is_google_user=False,
        is_admin=True,
    )
    db.session.add(admin)
    db.session.commit()
    print("✅ Created admin user:", email)


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        import models  # noqa: F401 (register models)
        db.create_all()
        seed_admin()
