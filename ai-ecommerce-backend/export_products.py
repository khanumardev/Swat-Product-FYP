from app import app, db
from models.product import Product
import json

with app.app_context():
    products = Product.query.all()
    product_list = []
    for p in products:
        combined_text = f"{p.name} {p.category} {p.description} {p.purpose}".strip()
        
        product_list.append({
            "id": p.id,
            "name": p.name,
            "category": p.category,
            "description": p.description or "",
            "purpose": p.purpose or "",
            "price": p.price,
            "stock": p.stock,
            "combined_text": combined_text
        })
    
    with open("products_export.json", "w") as f:
        json.dump(product_list, f, indent=4)
    
    print(f"✅ Exported {len(product_list)} products to products_export.json")
    print("\n📋 Sample product:")
    print(json.dumps(product_list[0], indent=2) if product_list else "No products found")