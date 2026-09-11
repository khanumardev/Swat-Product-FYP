import os
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

from flask import Flask, jsonify
from flask_cors import CORS
from flask_migrate import Migrate
from flask_mail import Mail
from routes.ai import ai_bp
from config.db import DevelopmentConfig
from extensions import db
from routes.auth import auth_bp
from routes.products import products_bp
from routes.cart import cart_bp
from routes.orders import orders_bp
from routes.wishlist import wishlist_bp
from routes.user import user_bp
from routes.admin import admin_bp
from routes.comments import comments_bp
from routes.ratings import ratings_bp
from routes.chatbot import chatbot_bp
mail = Mail()

def create_app(config_class=DevelopmentConfig):

    app = Flask(__name__)
    app.config.from_object(config_class)

    app.config["GOOGLE_CLIENT_ID"] = "mock_client_id_for_testing"

    app.config["MAIL_SERVER"] = app.config.get("MAIL_SERVER", "smtp.gmail.com")
    app.config["MAIL_PORT"] = app.config.get("MAIL_PORT", 587)
    app.config["MAIL_USE_TLS"] = app.config.get("MAIL_USE_TLS", True)
    app.config["MAIL_USERNAME"] = app.config.get("MAIL_USERNAME", "")
    app.config["MAIL_PASSWORD"] = app.config.get("MAIL_PASSWORD", "")
    app.config["MAIL_DEFAULT_SENDER"] = app.config.get("MAIL_DEFAULT_SENDER", "noreply@swatproducts.com")
    
    mail.init_app(app)

    db.init_app(app)
    Migrate(app, db)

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

    app.register_blueprint(auth_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(cart_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(wishlist_bp) 
    app.register_blueprint(user_bp)      
    app.register_blueprint(admin_bp)
    app.register_blueprint(comments_bp)
    app.register_blueprint(ratings_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(chatbot_bp)
    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "message": "Swat Products API is running."}), 200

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


app = create_app()
with app.app_context():
    from services.ai_service import load_ai_models
    success = load_ai_models()
    if success:
        print("✅ AI Recommendation System loaded successfully!")
    else:
        print("⚠️ AI Recommendation System failed to load")

if __name__ == "__main__":
    with app.app_context():
        import models
        db.create_all()
        print("✅  Database tables created.")

    app.run(host="0.0.0.0", port=5000, debug=True)