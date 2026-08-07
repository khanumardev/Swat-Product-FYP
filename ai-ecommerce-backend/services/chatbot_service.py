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


# ============ LLM INTENT PARSING ============

def parse_intent_with_llm(query, product_names):
    """
    Use LLM to understand the user's intent and extract entities.
    This replaces all keyword matching!
    """
    # Limit product names to avoid token overflow
    product_names_str = ", ".join(product_names[:20])
    
    prompt = f"""You are an AI assistant that helps understand shopping queries.

Available product names: {product_names_str}

User query: "{query}"

Analyze this query and return a JSON response with:
1. intent: One of [PRICE, COMPARISON, RECOMMENDATION, DETAILS, AVAILABILITY, CATEGORY, PURPOSE, SEARCH, GREETING, OUT_OF_TOPIC]
2. entities: Extract relevant information like:
   - For PRICE: price_type (cheapest/most_expensive), min_price, max_price
   - For COMPARISON: products (list of product names)
   - For DETAILS: product (product name)
   - For CATEGORY: category
   - For PURPOSE: purpose
   - For AVAILABILITY: product (product name)
3. is_product_related: true/false

Examples:
- Query: "What's the cheapest product?"
  → {{"intent": "PRICE", "entities": {{"price_type": "cheapest"}}, "is_product_related": true}}
  
- Query: "Compare Iphone 17 and Samsung"
  → {{"intent": "COMPARISON", "entities": {{"products": ["Iphone 17", "Samsung"]}}, "is_product_related": true}}

- Query: "Show me something for gaming"
  → {{"intent": "PURPOSE", "entities": {{"purpose": "gaming"}}, "is_product_related": true}}

- Query: "What's the weather today?"
  → {{"intent": "OUT_OF_TOPIC", "entities": {{}}, "is_product_related": false}}

- Query: "Tell me about the Table"
  → {{"intent": "DETAILS", "entities": {{"product": "Table"}}, "is_product_related": true}}

Return ONLY the JSON, no other text."""

    try:
        response = ollama.generate(model=LLM_MODEL, prompt=prompt)
        result = json.loads(response['response'].strip())
        return result
    except Exception as e:
        logger.error(f"LLM intent parsing error: {e}")
        return {"intent": "SEARCH", "entities": {}, "is_product_related": True}


def get_all_product_names(df):
    """Get list of all product names for context."""
    return df['name'].tolist() if 'name' in df.columns else []


# ============ SMART RETRIEVAL BASED ON INTENT ============

def smart_retrieve(df, intent, entities, top_k=5):
    """
    Retrieve products based on LLM-parsed intent and entities.
    NOW INCLUDES OUT-OF-STOCK PRODUCTS with stock status.
    """
    df_copy = df.copy()
    
    # ====== PRICE INTENT ======
    if intent == "PRICE":
        price_type = entities.get("price_type", "")
        min_price = entities.get("min_price")
        max_price = entities.get("max_price")
        
        if price_type == "cheapest":
            # Show cheapest products (all stocks)
            return df_copy.sort_values(by='price', ascending=True).head(top_k)
        
        if price_type == "most_expensive":
            # Show most expensive products (all stocks)
            return df_copy.sort_values(by='price', ascending=False).head(top_k)
        
        if min_price is not None and max_price is not None:
            filtered = df_copy[(df_copy['price'] >= min_price) & (df_copy['price'] <= max_price)]
            return filtered.sort_values(by='price', ascending=True).head(top_k * 2)
        
        if min_price is not None:
            filtered = df_copy[df_copy['price'] <= min_price]
            return filtered.sort_values(by='price', ascending=True).head(top_k * 2)
        
        return df_copy.sort_values(by='price', ascending=True).head(top_k)
    
    # ====== COMPARISON INTENT ======
    if intent == "COMPARISON":
        product_names = entities.get("products", [])
        results = pd.DataFrame()
        for name in product_names:
            if not name:
                continue
            # Try exact match
            match = df_copy[df_copy['name'].str.lower() == name.lower()]
            if len(match) == 0:
                # Try partial match
                match = df_copy[df_copy['name'].str.lower().str.contains(name.lower(), na=False)]
            if len(match) > 0:
                results = pd.concat([results, match.iloc[0:1]])
        return results.head(3)
    
    # ====== DETAILS INTENT ======
    if intent == "DETAILS":
        product_name = entities.get("product", "")
        if product_name:
            match = df_copy[df_copy['name'].str.lower() == product_name.lower()]
            if len(match) == 0:
                match = df_copy[df_copy['name'].str.lower().str.contains(product_name.lower(), na=False)]
            return match.head(1)
        return pd.DataFrame()
    
    # ====== CATEGORY INTENT ======
    if intent == "CATEGORY":
        category = entities.get("category", "")
        if category and 'category' in df_copy.columns:
            matched = df_copy[df_copy['category'].str.lower().str.contains(category.lower(), na=False)]
            return matched.head(top_k * 2)
        return pd.DataFrame()
    
    # ====== PURPOSE INTENT ======
    if intent == "PURPOSE":
        purpose = entities.get("purpose", "")
        if purpose and 'purpose' in df_copy.columns:
            matched = df_copy[df_copy['purpose'].str.lower().str.contains(purpose.lower(), na=False)]
            return matched.head(top_k * 2)
        return pd.DataFrame()
    
    # ====== AVAILABILITY INTENT ======
    if intent == "AVAILABILITY":
        product_name = entities.get("product", "")
        if product_name:
            match = df_copy[df_copy['name'].str.lower().str.contains(product_name.lower(), na=False)]
            return match.head(5)
        return df_copy.head(5)
    
    # ====== RECOMMENDATION INTENT ======
    if intent == "RECOMMENDATION":
        # Return top products by price (all stocks)
        return df_copy.sort_values(by='price', ascending=False).head(top_k)
    
    # ====== DEFAULT: SEARCH ======
    return pd.DataFrame()


# ============ LLM RESPONSE GENERATION ============

def generate_response_with_llm(query, products_df, intent, entities):
    """
    Generate a natural response using LLM with product context.
    NOW INCLUDES STOCK STATUS for all products.
    """
    if len(products_df) == 0:
        return "I couldn't find any products matching your request. Could you try different keywords?"
    
    # Format products for LLM with stock status
    products_text = ""
    for idx, p in products_df.iterrows():
        stock = p.get('stock', 0)
        stock_status = "In Stock" if stock > 0 else "Out of Stock"
        stock_emoji = "✅" if stock > 0 else "❌"
        products_text += f"""
Product:
- Name: {p['name']}
- Category: {p['category']}
- Price: Rs. {p['price']:,.0f}
- Description: {p['description']}
- Purpose: {p.get('purpose', 'General')}
- Stock: {stock_status} {stock_emoji}
---"""
    
    # Build prompt with context
    prompt = f"""You are ZamaAI, a friendly shopping assistant for Swat Products store.

The user asked: "{query}"

Based on the user's query, here are the relevant products from our store:
{products_text}

Your task:
1. Respond naturally and conversationally to the user's query.
2. Use ONLY the product information provided above.
3. Be helpful and friendly.
4. If the user asked for a comparison, compare the products clearly.
5. If the user asked for the cheapest/most expensive, highlight that clearly.
6. If the user asked for details, provide comprehensive information.
7. ALWAYS mention the stock status of each product (In Stock or Out of Stock).
8. If a product is Out of Stock, mention that clearly.
9. Keep responses clear and engaging (2-4 sentences).
10. Use emojis occasionally to make responses friendly.

Response:"""

    try:
        response = ollama.generate(model=LLM_MODEL, prompt=prompt)
        return response['response'].strip()
    except Exception as e:
        logger.error(f"LLM generation error: {e}")
        return generate_fallback_response(products_df)


def generate_fallback_response(products_df):
    """Generate simple response when LLM fails - includes stock status."""
    if len(products_df) == 0:
        return "I couldn't find any products. Please try again."
    
    response = f"I found {len(products_df)} products:\n\n"
    for idx, p in products_df.iterrows():
        stock = p.get('stock', 0)
        stock_status = "In Stock" if stock > 0 else "Out of Stock"
        response += f"• {p['name']} - Rs. {p['price']:,.0f} ({stock_status})\n"
        response += f"  {p['description'][:80]}...\n\n"
    return response


# ============ OUT OF TOPIC DETECTION ============

def get_out_of_topic_response():
    """Generate response for out-of-topic questions."""
    return """I'm sorry, I can only help with questions about products in our **Swat Products** store. 🛍️

I can help you with:
- 🔍 Finding products by name, category, or purpose
- 💰 Price information and comparisons
- 🎯 Product recommendations
- 📝 Product details and availability

Try asking:
- "What's the best gaming phone?"
- "Show me products under Rs. 5000"
- "Compare Iphone 17 and Samsung"
- "Is the Table in stock?"

How can I help you with our products today? 🌟"""


# ============ MAIN CHATBOT FUNCTION ============

def get_chatbot_response(user_query, top_k=5, similarity_threshold=0.3, session_id=None):
    """
    Main chatbot function - LLM-First approach.
    Uses LLM to understand intent, then smart retrieval, then LLM to respond.
    NOW INCLUDES OUT-OF-STOCK PRODUCTS with stock status.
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
        # STEP 1: Use LLM to understand the query (if available)
        if llm_available:
            product_names = get_all_product_names(df)
            parsed = parse_intent_with_llm(user_query, product_names)
            
            intent = parsed.get("intent", "SEARCH")
            entities = parsed.get("entities", {})
            is_product_related = parsed.get("is_product_related", True)
            
            logger.info(f"LLM Parsed - Intent: {intent}, Entities: {entities}")
            
            # Handle out of topic
            if not is_product_related or intent == "OUT_OF_TOPIC":
                return get_out_of_topic_response()
            
            # STEP 2: Smart retrieval based on intent
            result_df = smart_retrieve(df, intent, entities, top_k=top_k)
            
            # STEP 3: If no results, fallback to FAISS
            if len(result_df) == 0:
                logger.info("No results from smart retrieval, using FAISS")
                query_vector = model.encode([user_query]).astype("float32")
                search_k = min(top_k * 3, index.ntotal)
                distances, indices = index.search(query_vector, search_k)
                
                for position, idx in enumerate(indices[0]):
                    if idx < len(df):
                        product = df.iloc[idx]
                        result_df = pd.concat([result_df, product.to_frame().T])
                        if len(result_df) >= top_k:
                            break
            
            # STEP 4: If still no results, fallback
            if len(result_df) == 0:
                return "I couldn't find any products matching your query. Could you try different keywords?"
            
            # STEP 5: Generate response using LLM
            response = generate_response_with_llm(user_query, result_df, intent, entities)
            return response
        
        # ====== FALLBACK: If LLM is not available, use FAISS + simple response ======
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
    """Generate fallback response from product list - includes stock status."""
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