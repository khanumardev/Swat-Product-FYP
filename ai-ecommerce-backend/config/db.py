import os
from dotenv import load_dotenv

load_dotenv()  

class Config:
    """Base configuration. Values are read from environment variables."""

    
    SECRET_KEY = os.getenv("SECRET_KEY", "change-me-in-production")
    DEBUG = False

    
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///swat_products.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "jwt-secret-change-me")
    JWT_EXPIRY_HOURS = int(os.getenv("JWT_EXPIRY_HOURS", 24))

    
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")

    
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False
