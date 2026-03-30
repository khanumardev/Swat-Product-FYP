from flask import Flask, jsonify
from flask_cors import CORS
from flask_migrate import Migrate
from flask_mail import Mail  # Add this import

from config.db import DevelopmentConfig
from extensions import db
from routes.auth import auth_bp
from routes.products import products_bp
from routes.cart import cart_bp
from routes.orders import orders_bp
from routes.wishlist import wishlist_bp
from routes.user import user_bp
from routes.admin import admin_bp
# Initialize Mail globally
mail = Mail()

def create_app(config_class=DevelopmentConfig):
    """
    Application factory.
    Creates and configures the Flask app.
    """
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Mock Google OAuth config (TESTING ONLY)
    # This is intentionally hardcoded to support local testing without real Google credentials.
    app.config["GOOGLE_CLIENT_ID"] = "mock_client_id_for_testing"

    # ── Email Configuration ──────────────────────────────────────────
    # Add these email settings
    app.config["MAIL_SERVER"] = app.config.get("MAIL_SERVER", "smtp.gmail.com")
    app.config["MAIL_PORT"] = app.config.get("MAIL_PORT", 587)
    app.config["MAIL_USE_TLS"] = app.config.get("MAIL_USE_TLS", True)
    app.config["MAIL_USERNAME"] = app.config.get("MAIL_USERNAME", "")
    app.config["MAIL_PASSWORD"] = app.config.get("MAIL_PASSWORD", "")
    app.config["MAIL_DEFAULT_SENDER"] = app.config.get("MAIL_DEFAULT_SENDER", "noreply@swatproducts.com")
    
    # Initialize Mail
    mail.init_app(app)

    # ── Extensions ──────────────────────────────────────────
    db.init_app(app)
    Migrate(app, db)   # enables `flask db init / migrate / upgrade`

    # ── CORS ────────────────────────────────────────────────
    # Allow requests from the React dev server(s)
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",
                    "http://127.0.0.1:5173",
                    "http://localhost:3000",
                    app.config.get("FRONTEND_URL"),
                ]
            }
        },
        supports_credentials=True,
    )

    # ── Register Blueprints ──────────────────────────────────
    app.register_blueprint(auth_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(cart_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(wishlist_bp) 
    app.register_blueprint(user_bp)      
    app.register_blueprint(admin_bp)
    # ── Health-check route ───────────────────────────────────
    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "message": "Swat Products API is running."}), 200

    # ── Global error handlers ────────────────────────────────
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"error": "Internal server error."}), 500

    return app


# ── Create tables on first run ───────────────────────────────
app = create_app()

if __name__ == "__main__":
    with app.app_context():
        # Import all models before creating tables
        import models  # noqa: F401
        db.create_all()
        print("✅  Database tables created.")

    app.run(host="0.0.0.0", port=5000, debug=True)