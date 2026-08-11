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


def format_products_for_llm(df, max_products=50):
    """Format ALL products for LLM context with REAL-TIME stock"""
    products_text = ""
    for idx, p in df.head(max_products).iterrows():
        # Get REAL-TIME stock from database
        real_stock = get_real_time_stock_for_chatbot(int(p['id']))
        stock_status = "In Stock" if real_stock > 0 else "Out of Stock"
        stock_emoji = "✅" if real_stock > 0 else "❌"
        products_text += f"""
Product {idx+1}:
- Name: {p['name']}
- Category: {p['category']}
- Price: Rs. {p['price']:,.0f}
- Description: {p['description']}
- Purpose: {p.get('purpose', 'General')}
- Stock: {stock_status} {stock_emoji}
---"""
    
    # Add a clear warning to prevent hallucination
    products_text += """

⚠️ IMPORTANT: THIS IS THE COMPLETE LIST OF PRODUCTS AVAILABLE IN THE STORE.
- ONLY recommend products from this list.
- NEVER invent or suggest products not in this list.
- If no product matches, politely say so and suggest browsing other categories.
- DO NOT mention brands or products like "TP-Link", "Archer AX20", or any other product not listed above."""
    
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
3. If the user asks for a CATEGORY (e.g., "gaming keyboard", "wifi router"):
   - Find all matching products
   - Include their stock status
4. If no products match, return: "No matching products found."
5. DO NOT suggest "Wireless Headphones" when the user asks for a "keyboard" - they are different products!
6. The list above is the ONLY source of products you can recommend.
7. If you see a product is "Out of Stock ❌", mention that clearly.
8. If there are NO matching products, say so honestly.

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
   - "wifi router" → router products

2. Find the products from the list above that BEST match.
3. Return ONLY the matching products from the list.

Return ONLY the products that match, formatted like this:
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
- Be honest about stock status."""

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

Here are the EXACT matching products from our store:
{llm_result}

CRITICAL RULES - YOU MUST FOLLOW THESE:
1. ALWAYS mention the product the user asked for if it's in the list above.
2. If the user asked for a SPECIFIC product (like "GMMK Pro keyboard") and it's OUT OF STOCK:
   - Clearly say: "The GMMK Pro keyboard is currently Out of Stock ❌"
   - Then say: "Would you like me to suggest some alternatives?"
   - ONLY suggest alternatives from the list above
   - DO NOT pretend the headphones are a keyboard replacement
3. If the user asks for a CATEGORY (like "gaming keyboard", "wifi router") and the product is OUT OF STOCK:
   - Say it's out of stock
   - Suggest other products from the same category if available
   - If no other products in that category, suggest other categories
4. ONLY recommend products from the list above. NEVER invent products.
5. NEVER mention products like "TP-Link Archer AX20" or any other product not in the list.
6. If a product is out of stock, say so clearly with "Out of Stock ❌".
7. If a product is in stock, say "In Stock ✅".
8. If there are NO in-stock products that match, politely say so and offer to help with other products.
9. If you're unsure about a product, don't mention it.
10. Only recommend products that actually exist in the list above.

Generate a natural, conversational response:
1. Be friendly and helpful
2. Mention the best matching product first
3. Include price and stock status
4. Be honest about stock status
5. If the specific product is out of stock, say so clearly
6. Offer alternatives ONLY if the user wants them
7. Keep it concise (2-4 sentences)
8. Use emojis occasionally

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