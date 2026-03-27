from flask_sqlalchemy import SQLAlchemy

# Single shared SQLAlchemy instance — imported by models and app.py
db = SQLAlchemy()
