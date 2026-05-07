import logging
import pandas as pd
import numpy as np
from collections import defaultdict
from datetime import datetime
import re
import ollama

logger = logging.getLogger(__name__)


#LLM CONFIGURATION

LLM_MODEL = "llama3.2:3b"
USE_LLM = True


def is_ollama_available():
    """Check if Ollama is running and model is available"""
    try:
        response = ollama.list()
        models = [m.get('model', '') for m in response.get('models', [])]
        return any(LLM_MODEL in model for model in models)
    except Exception as e:
        logger.warning(f"Ollama not available: {e}")
        return False


def get_llm_response(user_query, products_data):
    """
    Generate a natural language response using local LLM (Ollama).
    """
    if not USE_LLM:
        return None
    
    # Format products data for the LLM
    products_text = ""
    for i, p in enumerate(products_data[:5], 1):  # Limit to top 5 products
        products_text += f"""
Product {i}:
- Name: {p['name']}
- Category: {p['category']}
- Price: Rs. {p['price']:,.0f}
- Description: {p['description']}
- Purpose: {p.get('purpose', 'General')}
"""
    
    prompt = f"""You are ZamaAI, a friendly and helpful shopping assistant for **Swat Products** store.

Here are the products available in our store:
{products_text}

The user asked: "{user_query}"

## IMPORTANT RULES:
1. If the question is NOT related to these products, politely say you can only help with product questions and suggest asking about products.
2. If the question IS about products, use the product data above to answer naturally.
3. Be conversational, friendly, and helpful.
4. Keep responses concise (2-3 sentences max).
5. You can recommend products, compare them, or provide details.
6. Use emojis occasionally to make responses engaging.
7. If asked for a comparison, highlight key differences like price and purpose.

## Your Response:"""

    try:
        response = ollama.generate(model=LLM_MODEL, prompt=prompt)
        return response['response'].strip()
    except Exception as e:
        logger.error(f"LLM error: {e}")
        return None


# ============ OUT OF TOPIC DETECTION (Fallback) ============

OUT_OF_TOPIC_KEYWORDS = [
    r'\bAI\b', r'artificial intelligence', r'machine learning',
    r'weather', r'temperature', r'forecast',
    r'news', r'politics', r'election',
    r'sports', r'football', r'cricket',
    r'movie', r'film', r'song', r'music',
    r'what is (?!the best|the price)', r'define', r'explain',
    r'how are you', r'what is your name', r'who made you',
]


def is_out_of_topic(query):
    query_lower = query.lower()
    for pattern in OUT_OF_TOPIC_KEYWORDS:
        if re.search(pattern, query_lower, re.IGNORECASE):
            return True
    return False


def get_out_of_topic_response():
    return """I'm sorry, I can only help with questions about products in our **Swat Products** store. 🛍️

Feel free to ask me:
- "What's the best gaming phone?"
- "Show me products under Rs. 5000"
- "Compare Iphone 17 and Samsung S27 Ultra"

How can I help you with our products today? 🌟"""


# ============ MAIN CHATBOT FUNCTION ============

def get_chatbot_response(user_query, top_k=3, similarity_threshold=0.3, session_id=None):
    """
    Generate a natural language response using LLM + FAISS.
    """
    from services.ai_service import get_model, get_index, get_products_df
    
    # Check if Ollama is available
    llm_available = is_ollama_available() if USE_LLM else False
    
    model = get_model()
    index = get_index()
    df = get_products_df()
    
    if model is None or index is None or df is None:
        return "I'm having trouble connecting to my product database. Please try again later."
    
    try:
        # STEP 1: FAISS Semantic Search
        query_vector = model.encode([user_query]).astype("float32")
        search_k = min(top_k * 3, index.ntotal)
        distances, indices = index.search(query_vector, search_k)
        
        results = []
        for position, idx in enumerate(indices[0]):
            if idx < len(df):
                product = df.iloc[idx]
                similarity = float(1 / (1 + distances[0][position]))
                
                purpose_value = product.get('purpose', '')
                if pd.isna(purpose_value):
                    purpose_value = ''
                
                description_value = product.get('description', '')
                if pd.isna(description_value):
                    description_value = ''
                
                if similarity >= similarity_threshold:
                    results.append({
                        "id": int(product['id']),
                        "name": str(product['name']),
                        "category": str(product['category']),
                        "description": str(description_value),
                        "price": float(product['price']),
                        "purpose": str(purpose_value),
                        "similarity": round(similarity, 3)
                    })
        
        results = sorted(results, key=lambda x: x['similarity'], reverse=True)[:top_k]
        
        if not results:
            return "I couldn't find any products matching your query. Could you try different keywords?"
        
        # STEP 2: Generate Response using LLM (if available)
        if llm_available:
            llm_response = get_llm_response(user_query, results)
            if llm_response:
                return llm_response
        
        # STEP 3: Fallback to keyword-based response
        return generate_fallback_response(user_query, results)
        
    except Exception as e:
        logger.error(f"Chatbot error: {str(e)}")
        return "I'm sorry, I encountered an error while searching for products. Please try again."


def generate_fallback_response(user_query, products):
    """Generate fallback response when LLM is unavailable"""
    if len(products) == 1:
        p = products[0]
        return f"I found **{p['name']}**!\n\n💵 **Price**: Rs. {p['price']:,.0f}\n📝 **Description**: {p['description']}\n\nWould you like me to tell you more about {p['name']}?"
    
    response = f"I found {len(products)} products matching your search:\n\n"
    for i, p in enumerate(products, 1):
        response += f"{i}. **{p['name']}** - Rs. {p['price']:,.0f}\n"
        response += f"   {p['description'][:80]}...\n\n"
    response += f"Which one interests you? Just tell me the name!"
    return response


# ============ SESSION MANAGEMENT FUNCTIONS ============

def create_session(user_id, title="New Conversation"):
    from extensions import db
    from models.chat_session import ChatSession
    try:
        session = ChatSession(user_id=user_id, title=title[:200])
        db.session.add(session)
        db.session.commit()
        return session.id
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to create session: {str(e)}")
        return None


def save_message(session_id, role, content):
    from extensions import db
    from models.chat_message import ChatMessage
    from models.chat_session import ChatSession
    try:
        message = ChatMessage(session_id=session_id, role=role, content=content)
        db.session.add(message)
        session = ChatSession.query.get(session_id)
        if session:
            session.updated_at = datetime.utcnow()
        db.session.commit()
        return message.id
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to save message: {str(e)}")
        return None


def get_session_messages(session_id, user_id):
    from extensions import db
    from models.chat_session import ChatSession
    from models.chat_message import ChatMessage
    try:
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if not session:
            return None
        messages = session.messages.order_by(ChatMessage.created_at.asc()).all()
        return [msg.to_dict() for msg in messages]
    except Exception as e:
        logger.error(f"Failed to get messages: {str(e)}")
        return None


def get_user_sessions(user_id):
    from extensions import db
    from models.chat_session import ChatSession
    try:
        sessions = ChatSession.query.filter_by(user_id=user_id).order_by(ChatSession.updated_at.desc()).all()
        return [session.to_dict() for session in sessions]
    except Exception as e:
        logger.error(f"Failed to get user sessions: {str(e)}")
        return []


def update_session_title(session_id, first_message):
    from extensions import db
    from models.chat_session import ChatSession
    try:
        session = ChatSession.query.get(session_id)
        if session and session.title == "New Conversation":
            new_title = first_message[:47] + "..." if len(first_message) > 47 else first_message
            session.title = new_title
            db.session.commit()
            return True
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to update session title: {str(e)}")
    return False


def delete_session(session_id, user_id):
    from extensions import db
    from models.chat_session import ChatSession
    try:
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        if session:
            db.session.delete(session)
            db.session.commit()
            return True
        return False
    except Exception as e:
        db.session.rollback()
        logger.error(f"Failed to delete session: {str(e)}")
        return False


def load_session_history(session_id, user_id):
    messages = get_session_messages(session_id, user_id)
    if messages is None:
        return None
    return [{"text": msg["content"], "isBot": msg["role"] == "bot"} for msg in messages]


def get_session_by_id(session_id, user_id):
    from extensions import db
    from models.chat_session import ChatSession
    try:
        session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
        return session.to_dict() if session else None
    except Exception as e:
        logger.error(f"Failed to get session: {str(e)}")
        return None


def get_chatbot_suggestions():
    """Return suggested questions for the chatbot UI."""
    return [
        "What's the best gaming phone?",
        "Show me products under Rs. 5000",
        "Compare Iphone 17 and Samsung S27 Ultra",
        "What accessories do you have?",
        "Recommend something for office work"
    ]