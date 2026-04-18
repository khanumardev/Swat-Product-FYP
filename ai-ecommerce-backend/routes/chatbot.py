from flask import Blueprint, request, jsonify
from utils.jwt_helper import login_required
from services.chatbot_service import get_chatbot_response, get_chatbot_suggestions

chatbot_bp = Blueprint("chatbot", __name__, url_prefix="/api/chatbot")


@chatbot_bp.route("/chat", methods=["POST"])
def chat():
    """Send a message to the chatbot and get a response"""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    query = data.get("query", "").strip()
    if not query:
        return jsonify({"error": "Query is required."}), 400
    
    top_k = data.get("top_k", 3)
    threshold = data.get("threshold", 0.3)
    
    response = get_chatbot_response(query, top_k=top_k, similarity_threshold=threshold)
    
    return jsonify({
        "query": query,
        "response": response,
        "status": "success"
    }), 200


@chatbot_bp.route("/suggestions", methods=["GET"])
def get_suggestions():
    """Get suggested questions for the chatbot"""
    suggestions = get_chatbot_suggestions()
    
    return jsonify({
        "suggestions": suggestions
    }), 200


@chatbot_bp.route("/status", methods=["GET"])
def chatbot_status():
    """Check if chatbot is operational"""
    from services.ai_service import get_model, get_index, get_products_df
    
    model = get_model()
    index = get_index()
    df = get_products_df()
    
    is_ready = model is not None and index is not None and df is not None
    
    return jsonify({
        "ready": is_ready,
        "products_count": len(df) if df is not None else 0,
        "message": "Chatbot is ready!" if is_ready else "Chatbot is initializing..."
    }), 200