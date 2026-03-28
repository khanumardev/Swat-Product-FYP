"""
Set `purpose` on existing products by exact name match.

Run after migration (from ai-ecommerce-backend/):
  python seed_product_purposes.py
"""
from app import create_app
from extensions import db
from models.product import Product

# Exact product name -> purpose string (comma-separated where needed)
PURPOSE_BY_NAME = {
    "Traditional Swat Shawl - Premium": "Office Work, Student",
    "Swat Wooden Handicraft Box": "Home Decor",
    "Traditional Embroidered Clutch": "Office Work, Student",
    "Swat Stone Necklace Set": "Office Work",
    "Peshawari Leather Sandals": "Traveling, Student",
    "Swat Woolen Scarf": "Student, Traveling",
}


def seed():
    updated = 0
    for name, purpose in PURPOSE_BY_NAME.items():
        p = Product.query.filter_by(name=name).first()
        if not p:
            print(f"⚠️  Not found (skipped): {name}")
            continue
        p.purpose = purpose
        updated += 1
    db.session.commit()
    print(f"✅ Updated purpose on {updated} product(s).")


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        import models  # noqa: F401
        seed()
