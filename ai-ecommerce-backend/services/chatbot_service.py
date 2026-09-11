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


def get_real_time_stock_for_chatbot(product_id):
    """Get real-time stock from database for chatbot"""
    try:
        from app import app
        from models.product import Product
        
        with app.app_context():
            product = Product.query.get(product_id)
            if product:
                return product.stock or 0
    except Exception as e:
        logger.error(f"Failed to fetch real-time stock for {product_id}: {e}")
    return 0


def _safe_string_chatbot(value):
    """Safely convert any value to string, handling None and NaN"""
    if value is None:
        return ""
    if pd.isna(value):
        return ""
    return str(value)


def format_products_for_llm(df, max_products=50):
    """Format ALL products for LLM context with REAL-TIME stock and ENRICHED descriptions"""
    from services.ai_service import get_enriched_description
    
    products_text = ""
    for idx, p in df.head(max_products).iterrows():
        # Safely get values
        product_id = int(p['id'])
        product_name = _safe_string_chatbot(p['name'])
        category = _safe_string_chatbot(p['category'])
        purpose = _safe_string_chatbot(p.get('purpose', ''))
        description = _safe_string_chatbot(p.get('description', ''))
        price = float(p['price'])
        
        # Get REAL-TIME stock from database
        real_stock = get_real_time_stock_for_chatbot(product_id)
        stock_status = "In Stock" if real_stock > 0 else "Out of Stock"
        stock_emoji = "✅" if real_stock > 0 else "❌"
        
        # Get ENRICHED description (LLM-generated if original is weak)
        enriched_desc = get_enriched_description(
            product_id,
            product_name,
            category,
            purpose,
            description
        )
        
        products_text += f"""
Product {idx+1}:
- Name: {product_name}
- Category: {category}
- Price: Rs. {price:,.0f}
- Description: {enriched_desc}
- Purpose: {purpose if purpose else 'General'}
- Stock: {stock_status} {stock_emoji}
---"""
    
    # Add warning
    products_text += """

⚠️⚠️⚠️ CRITICAL WARNING ⚠️⚠️⚠️
THIS IS THE COMPLETE AND EXHAUSTIVE LIST OF PRODUCTS IN THE STORE.
- There are NO OTHER products in this store.
- DO NOT invent, make up, or imagine any product that is not in this list.
- DO NOT use product names like "AudioMaster", "SoundWave", "TP-Link", "Archer AX20", or any other brand not listed above.
- If the user asks about a category and only ONE product exists, recommend ONLY that ONE product.
- If you mention a product that is not in this list, you are HALLUCINATING and this is STRICTLY FORBIDDEN.
- If you are unsure whether a product exists, say "I don't have that product in my store."
- ONLY recommend products from the list above.
- DO NOT list the SAME product TWICE. Each product should appear ONLY ONCE in your response.
- If you mention a product, do not mention it again as a "top pick" or "alternative" if it was already listed."""
    
    return products_text


# ============ LLM UNDERSTANDING + SEARCH ============

def understand_and_find_products_with_llm(user_query, df):
    """
    Let the LLM understand the query and find matching products.
    NO keyword matching - the LLM does the thinking!
    """
    products_text = format_products_for_llm(df)
    
    prompt = f"""You are an intelligent shopping assistant for Swat Products store.

Here are ALL the products available in the store (THIS IS THE COMPLETE LIST):
{products_text}

The user asked: "{user_query}"

CRITICAL RULES - YOU MUST FOLLOW THESE:
1. ONLY select products from the list above. NEVER invent products.
2. If the user asks for a SPECIFIC product (e.g., "GMMK Pro keyboard"):
   - Find that exact product if it exists
   - Return it even if it's out of stock
3. If the user asks for a CATEGORY (e.g., "phones", "gaming keyboard", "wifi router", "wireless headphones"):
   - Find ALL matching products from the list
   - Include their stock status
   - DO NOT pick just one - return ALL that match
   - DO NOT INVENT additional products to make the list look longer!
4. If no products match, return: "No matching products found."
5. The list above is the ONLY source of products you can recommend.
6. If you see a product is "Out of Stock ❌", mention that clearly.
7. If there are NO matching products, say so honestly.
8. DO NOT list the SAME product TWICE. Each product should appear only ONCE.

Your task:
1. UNDERSTAND what the user is looking for. Think about what they MEAN, not just exact words.
   - "phone" or "phones" → ALL smartphone products (Iphone 17, Samsung S27 Ultra)
   - "keyboard" → keyboard products
   - "typing device" → keyboard products (same meaning!)
   - "gaming input" → keyboard, mouse, or gaming accessories
   - "mechanical keys" → mechanical keyboard
   - "something for coding" → keyboard, laptop, or monitor
   - "handset" → smartphones (same meaning!)
   - "wireless earphones" → headphones or earbuds
   - "wifi router" → router products
   - "wireless headphones" → ONLY products named "Wireless Headphones"

2. Find ALL products from the list above that match.
3. Return ALL matching products from the list.
4. Each product should appear ONLY ONCE in your response.

Return ALL products that match, formatted like this for EACH product:
Product Name: [name]
Category: [category]
Price: [price]
Description: [description]
Stock: [In Stock/Out of Stock]
---

If no products match, return: "No matching products found."

REMEMBER: 
- A keyboard is NOT headphones. Only return keyboards for keyboard queries.
- A router is NOT headphones. Only return routers for router queries.
- For "phones", return ALL phones available.
- Be honest about stock status.
- LIST ALL MATCHING PRODUCTS, NOT JUST ONE!
- If only ONE product matches, return ONLY that ONE product.
- DO NOT LIST THE SAME PRODUCT TWICE!
- DO NOT INVENT PRODUCTS that don't exist in the list above!"""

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

Here are ALL the matching products from our store (THIS IS THE COMPLETE LIST):
{llm_result}

CRITICAL RULES - YOU MUST FOLLOW THESE:
1. LIST ALL matching products from the list above. Do NOT pick just one.
2. If there are multiple products, mention each one with its price and stock status.
3. If the user asks for a category (like "phones"), list ALL phones available.
4. If the user asks for a feature (like "RGB lighting"), list ALL products with that feature.
5. For each product, include: name, price, and stock status (In Stock ✅ or Out of Stock ❌).
6. If a product is out of stock, say so clearly.
7. If a product is in stock, say so clearly.
8. ONLY recommend products from the list above. NEVER invent products.
9. NEVER mention products like "AudioMaster", "SoundWave", "TP-Link Archer AX20", or any other product not in the list.
10. If the list above shows only ONE product, recommend ONLY that ONE product. DO NOT invent additional products.
11. If the user asks about a category and no products match, say "I don't have that product in my store."
12. DO NOT list the SAME product TWICE. Each product should appear only ONCE in your response.
13. If a product is already mentioned, do not mention it again as a "top pick" or "alternative" if it was already listed.

Generate a natural, conversational response:
1. Be friendly and helpful
2. Start by acknowledging what the user is looking for
3. List ALL matching products with their price and stock status
4. If there are multiple options, help the user decide by highlighting differences
5. If there's only ONE product, mention just that ONE product
6. Keep it concise (3-5 sentences)
7. Use emojis occasionally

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
                        
                        # Get REAL-TIME stock
                        real_stock = get_real_time_stock_for_chatbot(int(product['id']))
                        
                        if similarity >= similarity_threshold:
                            results.append({
                                "id": int(product['id']),
                                "name": str(product['name']),
                                "category": str(product['category']),
                                "description": str(description_value),
                                "price": float(product['price']),
                                "purpose": str(purpose_value),
                                "stock": real_stock,
                                "similarity": round(similarity, 3)
                            })
                
                results = sorted(results, key=lambda x: x['similarity'], reverse=True)[:top_k]
                
                if not results:
                    return "I couldn't find any products matching your query. Could you try different keywords?"
                
                # Check if the user asked for a specific product
                user_query_lower = user_query.lower()
                specific_product = None
                for product in results:
                    product_name = product['name'].lower()
                    if product_name in user_query_lower or any(word in user_query_lower for word in product_name.split()[:2]):
                        specific_product = product
                        break
                
                # If specific product found but out of stock
                if specific_product and specific_product.get('stock', 0) == 0:
                    return f"The **{specific_product['name']}** is currently Out of Stock ❌ at Rs. {specific_product['price']:,.0f}. Would you like me to suggest some alternatives? 😊"
                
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
                    
                    # Get REAL-TIME stock
                    real_stock = get_real_time_stock_for_chatbot(int(product['id']))
                    
                    if similarity >= similarity_threshold:
                        results.append({
                            "id": int(product['id']),
                            "name": str(product['name']),
                            "category": str(product['category']),
                            "description": str(description_value),
                            "price": float(product['price']),
                            "purpose": str(purpose_value),
                            "stock": real_stock,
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
    """Generate fallback response from product list - lists ALL products"""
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