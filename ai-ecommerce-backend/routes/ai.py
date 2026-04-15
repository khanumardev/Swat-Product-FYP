from flask import Blueprint, request, jsonify
from utils.jwt_helper import login_required, admin_required
from services.ai_service import semantic_search, get_similar_products, cold_start_recommendations, retrain_ai_models

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/search", methods=["POST"])
def search_products():
    """Semantic search for products using AI"""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    query = data.get("query", "").strip()
    if not query:
        return jsonify({"error": "Query is required."}), 400
    
    limit = data.get("limit", 5)
    
    results = semantic_search(query, top_k=limit)
    
    return jsonify({
        "query": query,
        "results": results,
        "count": len(results)
    }), 200


@ai_bp.route("/similar/<int:product_id>", methods=["GET"])
def similar_products(product_id):
    """Get products similar to a given product"""
    limit = request.args.get("limit", 4, type=int)
    
    results = get_similar_products(product_id, top_k=limit)
    
    return jsonify({
        "product_id": product_id,
        "recommendations": results,
        "count": len(results)
    }), 200


@ai_bp.route("/recommendations/cold-start", methods=["GET"])
def cold_start():
    """Get recommendations for new users (cold start)"""
    limit = request.args.get("limit", 6, type=int)
    
    results = cold_start_recommendations(top_k=limit)
    
    return jsonify({
        "recommendations": results,
        "count": len(results)
    }), 200


@ai_bp.route("/recommendations/personalized", methods=["GET"])
@login_required
def personalized_recommendations(current_user_id):
    """Personalized recommendations based on user behavior (purchases, cart, wishlist, ratings)"""
    limit = request.args.get("limit", 6, type=int)
    
    # Import the personalized recommendation function
    from services.ai_service import get_personalized_recommendations
    
    results = get_personalized_recommendations(current_user_id, top_k=limit)
    
    return jsonify({
        "user_id": current_user_id,
        "recommendations": results,
        "count": len(results),
        "type": "personalized"
    }), 200


@ai_bp.route("/retrain", methods=["POST"])
@admin_required
def retrain(current_user_id):
    """Retrain AI model with current products (Admin only)"""
    try:
        product_count = retrain_ai_models()
        
        if product_count:
            return jsonify({
                "message": "AI model retrained successfully!",
                "products_count": product_count,
                "status": "success"
            }), 200
        else:
            return jsonify({
                "error": "Failed to retrain AI model",
                "status": "error"
            }), 500
            
    except Exception as e:
        return jsonify({
            "error": str(e),
            "status": "error"
        }), 500


@ai_bp.route("/status", methods=["GET"])
@admin_required
def ai_status(current_user_id):
    """Check AI model status (Admin only)"""
    from services.ai_service import get_products_df, get_index
    
    df = get_products_df()
    index = get_index()
    
    return jsonify({
        "loaded": df is not None and index is not None,
        "products_count": len(df) if df is not None else 0,
        "index_vectors": index.ntotal if index is not None else 0
    }), 200