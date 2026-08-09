import logging
import pandas as pd
import numpy as np
from collections import defaultdict
from datetime import datetime
import re
import json
import ollama

logger = logging.getLogger(__name__)


# ============ LLM CONFIGURATION ============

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


def get_all_product_names(df):
    """Get list of all product names for context."""
    return df['name'].tolist() if 'name' in df.columns else []


def format_products_for_llm(df, max_products=50):
    """Format products for LLM context"""
    products_text = ""
    for idx, p in df.head(max_products).iterrows():
        stock_status = "In Stock" if p.get('stock', 0) > 0 else "Out of Stock"
        products_text += f"""
Product {idx+1}:
- Name: {p['name']}
- Category: {p['category']}
- Price: Rs. {p['price']:,.0f}
- Description: {p['description']}
- Purpose: {p.get('purpose', 'General')}
- Stock: {stock_status}
---"""
    return products_text


# ============ LLM UNDERSTANDING + SEARCH ============

def understand_and_find_products_with_llm(user_query, df):
    """
    Let the LLM understand the query and find matching products.
    NO keyword matching - the LLM does the thinking!
    """
    products_text = format_products_for_llm(df)
    
    prompt = f"""You are an intelligent shopping assistant for Swat Products store.

Here are ALL the products available in the store:
{products_text}

The user asked: "{user_query}"

Your task:
1. UNDERSTAND what the user is looking for. Think about what they MEAN, not just exact words.
   - "keyboard" → keyboard products
   - "typing device" → keyboard products (same meaning!)
   - "gaming input" → keyboard, mouse, or gaming accessories
   - "mechanical keys" → mechanical keyboard
   - "something for coding" → keyboard, laptop, or monitor
   - "phone" → smartphones
   - "handset" → smartphones (same meaning!)
   - "wireless earphones" → headphones or earbuds

2. Find the products that BEST match what the user wants.
3. Return the matching products with their details.

Return ONLY the products that match, formatted like this:
Product Name: [name]
Category: [category]
Price: [price]
Description: [description]
Stock: [In Stock/Out of Stock]
---

If no products match, return: "No matching products found."

IMPORTANT: 
- Think about what the user MEANS, not just exact word matching.
- If the user asks for "keyboard", look for products with "keyboard" in name or description.
- If the user says "typing device", understand they want a keyboard.
- If the user says "gaming device", consider gaming products.
- Be smart about understanding the user's true intent!"""

    try:
        response = ollama.generate(model=LLM_MODEL, prompt=prompt)
        return response['response'].strip()
    except Exception as e:
        logger.error(f"LLM understanding error: {e}")
        return None


# ============ MAIN CHATBOT FUNCTION ============

def get_chatbot_response(user_query, top_k=5, similarity_threshold=0.3, session_id=None):
    """
    Main chatbot function - LLM does EVERYTHING.
    - Understands the query
    - Finds matching products
    - Generates response
    """
    from services.ai_service import get_model, get_index, get_products_df
    
    model = get_model()
    index = get_index()
    df = get_products_df()
    
    if model is None or index is None or df is None:
        return "I'm having trouble connecting to my product database. Please try again later."
    
    # Check if Ollama is available
    llm_available = is_ollama_available() if USE_LLM else False
    
    try:
        if llm_available:
            # Let LLM understand the query and find products
            llm_result = understand_and_find_products_with_llm(user_query, df)
            
            if llm_result and "No matching products found" not in llm_result:
                # Generate a natural response based on the LLM's understanding
                response_prompt = f"""You are ZamaAI, a friendly shopping assistant for Swat Products store.

The user asked: "{user_query}"

Based on your understanding, here are the matching products:
{llm_result}

Generate a natural, conversational response:
1. Be friendly and helpful
2. Mention the best matching product first
3. Include price and stock status
4. Keep it concise (2-4 sentences)
5. Use emojis occasionally

Response:"""
                
                response = ollama.generate(model=LLM_MODEL, prompt=response_prompt)
                return response['response'].strip()
            
            # If LLM didn't find anything, try FAISS as fallback
            else:
                logger.info("LLM found no products, using FAISS fallback")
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
                                "stock": int(product.get('stock', 0)),
                                "similarity": round(similarity, 3)
                            })
                
                results = sorted(results, key=lambda x: x['similarity'], reverse=True)[:top_k]
                
                if not results:
                    return "I couldn't find any products matching your query. Could you try different keywords?"
                
                return generate_fallback_response_from_list(results)
        
        # ====== FALLBACK: If LLM is not available, use FAISS ======
        else:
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
                            "stock": int(product.get('stock', 0)),
                            "similarity": round(similarity, 3)
                        })
            
            results = sorted(results, key=lambda x: x['similarity'], reverse=True)[:top_k]
            
            if not results:
                return "I couldn't find any products matching your query. Could you try different keywords?"
            
            return generate_fallback_response_from_list(results)
        
    except Exception as e:
        logger.error(f"Chatbot error: {str(e)}")
        return "I'm sorry, I encountered an error while searching for products. Please try again."


def generate_fallback_response_from_list(products):
    """Generate fallback response from product list"""
    if len(products) == 1:
        p = products[0]
        stock_status = "In Stock" if p.get('stock', 0) > 0 else "Out of Stock"
        return f"I found **{p['name']}**!\n\n💵 **Price**: Rs. {p['price']:,.0f}\n📝 **Description**: {p['description']}\n📦 **Stock**: {stock_status}\n\nWould you like me to tell you more about {p['name']}?"
    
    response = f"I found {len(products)} products matching your search:\n\n"
    for i, p in enumerate(products, 1):
        stock_status = "In Stock" if p.get('stock', 0) > 0 else "Out of Stock"
        response += f"{i}. **{p['name']}** - Rs. {p['price']:,.0f} ({stock_status})\n"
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