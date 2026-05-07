from flask import Blueprint, request, jsonify
from utils.jwt_helper import login_required
from services.chatbot_service import (
    get_chatbot_response, 
    get_chatbot_suggestions,
    save_message,
    get_session_messages,
    create_session,
    update_session_title,
    delete_session,
    get_user_sessions
)

chatbot_bp = Blueprint("chatbot", __name__, url_prefix="/api/chatbot")


@chatbot_bp.route("/chat", methods=["POST"])
@login_required
def chat(current_user_id):
    """Send a message to the chatbot and get a response (with session support and context awareness)"""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON."}), 400
    
    query = data.get("query", "").strip()
    if not query:
        return jsonify({"error": "Query is required."}), 400
    
    session_id = data.get("session_id", None)
    top_k = data.get("top_k", 3)
    threshold = data.get("threshold", 0.3)
    
    # Create a new session if not provided
    if not session_id:
        title = query[:50] + "..." if len(query) > 50 else query
        session_id = create_session(current_user_id, title)
    
    # Save user message
    save_message(session_id, "user", query)
    
    # Get chatbot response (pass session_id for context tracking)
    response_text = get_chatbot_response(
        query, 
        top_k=top_k, 
        similarity_threshold=threshold,
        session_id=str(session_id)  # Pass session_id for context tracking
    )
    
    # Save bot response
    save_message(session_id, "bot", response_text)
    
    # Update session title if it's the first message
    update_session_title(session_id, query)
    
    return jsonify({
        "session_id": session_id,
        "query": query,
        "response": response_text,
        "status": "success"
    }), 200


@chatbot_bp.route("/sessions", methods=["GET"])
@login_required
def get_sessions(current_user_id):
    """Get all chat sessions for the current user"""
    sessions = get_user_sessions(current_user_id)
    
    return jsonify({
        "sessions": sessions,
        "count": len(sessions)
    }), 200


@chatbot_bp.route("/sessions", methods=["POST"])
@login_required
def create_new_session(current_user_id):
    """Create a new chat session"""
    data = request.get_json(silent=True) or {}
    title = data.get("title", "New Conversation")
    
    session_id = create_session(current_user_id, title)
    
    return jsonify({
        "session_id": session_id,
        "message": "Session created successfully"
    }), 201


@chatbot_bp.route("/sessions/<int:session_id>", methods=["DELETE"])
@login_required
def delete_session_route(current_user_id, session_id):
    """Delete a chat session"""
    success = delete_session(session_id, current_user_id)
    
    if success:
        return jsonify({
            "message": "Session deleted successfully"
        }), 200
    else:
        return jsonify({
            "error": "Session not found or access denied"
        }), 404


@chatbot_bp.route("/sessions/<int:session_id>/messages", methods=["GET"])
@login_required
def get_messages(current_user_id, session_id):
    """Get all messages for a specific session"""
    messages = get_session_messages(session_id, current_user_id)
    
    if messages is None:
        return jsonify({
            "error": "Session not found or access denied"
        }), 404
    
    return jsonify({
        "session_id": session_id,
        "messages": messages,
        "count": len(messages)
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