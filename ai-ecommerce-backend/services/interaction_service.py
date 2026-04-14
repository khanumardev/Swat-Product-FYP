from extensions import db
from models.user_interaction import UserInteraction
import logging

logger = logging.getLogger(__name__)

# Weight values for different interactions
INTERACTION_WEIGHTS = {
    "purchase": 10.0,   # Strongest signal
    "cart": 5.0,        # Strong signal
    "wishlist": 3.0,    # Medium signal
    "view": 1.0         # Weak signal
}


def track_interaction(user_id, product_id, interaction_type):
    """Track user interaction with a product"""
    if not user_id:
        return
    
    weight = INTERACTION_WEIGHTS.get(interaction_type, 1.0)
    
    # Check if interaction already exists
    existing = UserInteraction.query.filter_by(
        user_id=user_id,
        product_id=product_id,
        interaction_type=interaction_type
    ).first()
    
    if existing:
        # Update timestamp (refresh the interaction)
        existing.created_at = db.func.now()
    else:
        interaction = UserInteraction(
            user_id=user_id,
            product_id=product_id,
            interaction_type=interaction_type,
            weight=weight
        )
        db.session.add(interaction)
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to track interaction: {str(e)}")


def remove_interaction(user_id, product_id, interaction_type):
    """Remove interaction when product is removed from cart/wishlist"""
    if not user_id:
        return
    
    interaction = UserInteraction.query.filter_by(
        user_id=user_id,
        product_id=product_id,
        interaction_type=interaction_type
    ).first()
    
    if interaction:
        db.session.delete(interaction)
        try:
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            logger.error(f"Failed to remove interaction: {str(e)}")


def get_user_preferences(user_id, limit=10):
    """Get user's preferred products based on interactions"""
    interactions = UserInteraction.query.filter_by(user_id=user_id).all()
    
    # Aggregate weights by product
    product_scores = {}
    for interaction in interactions:
        product_id = interaction.product_id
        score = product_scores.get(product_id, 0) + interaction.weight
        product_scores[product_id] = score
    
    # Sort by score descending
    sorted_products = sorted(product_scores.items(), key=lambda x: x[1], reverse=True)
    
    return [p[0] for p in sorted_products[:limit]]


def get_user_interaction_summary(user_id):
    """Get summary of user's interactions"""
    interactions = UserInteraction.query.filter_by(user_id=user_id).all()
    
    summary = {
        "purchases": [],
        "cart": [],
        "wishlist": [],
        "views": []
    }
    
    for interaction in interactions:
        if interaction.interaction_type == "purchase":
            summary["purchases"].append(interaction.product_id)
        elif interaction.interaction_type == "cart":
            summary["cart"].append(interaction.product_id)
        elif interaction.interaction_type == "wishlist":
            summary["wishlist"].append(interaction.product_id)
        elif interaction.interaction_type == "view":
            summary["views"].append(interaction.product_id)
    
    return summary