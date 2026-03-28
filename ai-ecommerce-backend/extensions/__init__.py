from flask_sqlalchemy import SQLAlchemy

# Single shared SQLAlchemy instance — imported by models and app.py
db = SQLAlchemy()

# Ensure Cart (and all models) are registered with SQLAlchemy metadata when the app loads.
# Import side effects: models/__init__.py imports User, Product, Cart.
