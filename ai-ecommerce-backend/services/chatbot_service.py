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

# Cap generation length. num_predict bumped to 400 to avoid mid-sentence cutoff.
LLM_OPTIONS = {
    "temperature": 0.3,
    "num_predict": 400,
    "num_ctx": 2048,
}

# Minimum FAISS similarity to keep a candidate.
# 1/(1+distance); 0.35 ≈ reasonably close, 0.30 is loose.
FAISS_SIMILARITY_THRESHOLD = 0.32

# Max products to enrich/send to the LLM (keeps prompt small → fast).
MAX_MATCHED_PRODUCTS = 6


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


def get_stock_map(product_ids):
    """Fetch stock for MANY products in ONE query. Returns {id: stock}."""
    if not product_ids:
        return {}
    try:
        from app import app
        from models.product import Product
        with app.app_context():
            rows = Product.query.filter(
                Product.id.in_(product_ids)
            ).with_entities(Product.id, Product.stock).all()
            return {int(pid): int(stock or 0) for pid, stock in rows}
    except Exception as e:
        logger.error(f"Failed to batch-fetch stock: {e}")
        return {}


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


# ============ FORMAT PRODUCTS FOR MATCHING (kept intact) ============
# No longer called by the main flow, but kept so nothing importing it breaks.

def format_products_for_matching(df, max_products=50):
    products_text = ""
    for idx, p in df.head(max_products).iterrows():
        product_id = int(p['id'])
        product_name = _safe_string_chatbot(p['name'])
        category = _safe_string_chatbot(p['category'])
        purpose = _safe_string_chatbot(p.get('purpose', ''))
        description = _safe_string_chatbot(p.get('description', ''))
        price = float(p['price'])
        
        featured_value = p.get('featured', False)
        is_featured = False
        try:
            if pd.notna(featured_value):
                is_featured = bool(featured_value)
        except Exception:
            is_featured = False
        
        real_stock = get_real_time_stock_for_chatbot(product_id)
        stock_status = "In Stock" if real_stock > 0 else "Out of Stock"
        stock_emoji = "✅" if real_stock > 0 else "❌"
        featured_marker = "⭐ FEATURED" if is_featured else ""
        
        products_text += f"""
Product {idx+1}:
- ID: {product_id}
- Name: {product_name}
- Category: {category}
- Price: Rs. {price:,.0f}
- Description: {description}
- Purpose: {purpose if purpose else 'General'}
- Stock: {stock_status} {stock_emoji}
- {featured_marker}
---"""
    return products_text


# ============ ENRICHED FORMATTING (ONLY FOR MATCHES) ============

def format_matched_products_with_enrichment(matched_products, df):
    from services.ai_service import get_enriched_description
    
    if not matched_products:
        return ""
    
    # Batched stock query
    stock_map = get_stock_map([item['id'] for item in matched_products])
    
    products_text = ""
    for item in matched_products:
        product_id = item['id']
        product_name = item['name']
        
        product_rows = df[df['id'] == product_id]
        if len(product_rows) == 0:
            logger.warning(f"⚠️ Product ID {product_id} not found in DataFrame")
            continue
        
        p = product_rows.iloc[0]
        category = _safe_string_chatbot(p['category'])
        purpose = _safe_string_chatbot(p.get('purpose', ''))
        description = _safe_string_chatbot(p.get('description', ''))
        price = float(p['price'])
        
        real_stock = stock_map.get(product_id, 0)
        stock_status = "In Stock" if real_stock > 0 else "Out of Stock"
        stock_emoji = "✅" if real_stock > 0 else "❌"
        
        enriched_desc = get_enriched_description(
            product_id, product_name, category, purpose, description
        )
        
        products_text += f"""
- Name: {product_name}
- Category: {category}
- Price: Rs. {price:,.0f}
- Description: {enriched_desc}
- Purpose: {purpose if purpose else 'General'}
- Stock: {stock_status} {stock_emoji}
---"""
    
    return products_text


# ============ STEP 1: FIND MATCHING PRODUCTS (FAISS SEMANTIC) ============
# FAISS is the primary matcher — no keyword scoring, no LLM in this step.
# A category sanity filter runs AFTER FAISS so semantically-similar-but-wrong-
# category products (e.g. laptop for "accessories") get dropped.

# Intent → allowed categories. Used to prune FAISS results.
# Only applied when the query clearly names one of these intents.
# Values must match what's in your DB's products.category column (case-insensitive).
INTENT_CATEGORY_FILTER = {
    "accessory":   {"accessories", "accessory", "peripheral", "peripherals"},
    "accessories": {"accessories", "accessory", "peripheral", "peripherals"},
    "peripheral":  {"accessories", "accessory", "peripheral", "peripherals"},
    "peripherals": {"accessories", "accessory", "peripheral", "peripherals"},
    "furniture":   {"home", "furniture", "office"},
    "clothing":    {"clothing", "fashion", "apparel", "wearable"},
    "electronics": {"electronics"},
}

# Popularity intent shortcut (not keyword matching — just "show featured").
POPULARITY_KEYWORDS = {
    "popular", "best seller", "bestseller", "trending", "featured",
    "recommended", "top pick", "top picks", "best products", "top products",
    "what's hot", "whats hot", "what's new", "whats new", "recommend",
}


def _detect_allowed_categories(user_query):
    """
    If the query clearly names an intent (accessories/furniture/...),
    return the allowed category set. Otherwise return None (no filter).
    """
    q = user_query.lower()
    for intent, cats in INTENT_CATEGORY_FILTER.items():
        if intent in q:
            return cats
    return None


def _faiss_search(user_query, df, top_k):
    """
    Run FAISS search and return list of (similarity, row) tuples sorted desc.
    Returns [] if FAISS/model unavailable.
    """
    try:
        from services.ai_service import get_model, get_index
        model = get_model()
        index = get_index()
        if model is None or index is None:
            return []
        vec = model.encode([user_query]).astype("float32")
        search_k = min(max(top_k * 4, top_k), int(index.ntotal))
        distances, indices = index.search(vec, search_k)
        out = []
        for pos, idx in enumerate(indices[0]):
            if idx < 0 or idx >= len(df):
                continue
            similarity = float(1 / (1 + distances[0][pos]))
            out.append((similarity, df.iloc[idx]))
        out.sort(key=lambda x: x[0], reverse=True)
        return out
    except Exception as e:
        logger.error(f"FAISS search error: {e}")
        return []


def find_matching_products(user_query, df):
    """
    FAISS-based semantic matcher (no LLM, no keyword scoring).
    Same signature and return shape as before: [{'id': int, 'name': str}, ...].

    Steps:
      1. Popularity intent → return featured products.
      2. Otherwise: FAISS search → similarity threshold → category filter
         (if the query names an intent) → top MAX_MATCHED_PRODUCTS.
    """
    if df is None or len(df) == 0:
        return []

    query_lower = user_query.lower().strip()

    # ---- Popularity intent (explicit behavior, not keyword matching) ----
    if any(kw in query_lower for kw in POPULARITY_KEYWORDS):
        if "featured" in df.columns:
            featured_df = df[df["featured"].fillna(False).astype(bool)]
            if len(featured_df) > 0:
                return [
                    {"id": int(r["id"]), "name": _safe_string_chatbot(r["name"])}
                    for _, r in featured_df.head(MAX_MATCHED_PRODUCTS).iterrows()
                ]
        top = df.sort_values(by="price", ascending=False).head(MAX_MATCHED_PRODUCTS)
        return [
            {"id": int(r["id"]), "name": _safe_string_chatbot(r["name"])}
            for _, r in top.iterrows()
        ]

    # ---- FAISS semantic search ----
    allowed_categories = _detect_allowed_categories(user_query)
    candidates = _faiss_search(user_query, df, MAX_MATCHED_PRODUCTS)

    results, seen = [], set()
    for similarity, row in candidates:
        if similarity < FAISS_SIMILARITY_THRESHOLD:
            continue
        category = _safe_string_chatbot(row.get("category")).lower()
        # If the query names an intent, drop products outside its categories.
        if allowed_categories is not None and category not in allowed_categories:
            continue
        pid = int(row["id"])
        if pid in seen:
            continue
        seen.add(pid)
        results.append({
            "id": pid,
            "name": _safe_string_chatbot(row["name"]),
        })
        if len(results) >= MAX_MATCHED_PRODUCTS:
            break

    # If the category filter was too strict and emptied the result,
    # fall back to unfiltered FAISS results (still thresholded) so the
    # user gets something rather than "nothing found".
    if not results and allowed_categories is not None:
        logger.info("⚠️ Category filter emptied results; falling back to unfiltered FAISS")
        for similarity, row in candidates:
            if similarity < FAISS_SIMILARITY_THRESHOLD:
                continue
            pid = int(row["id"])
            if pid in seen:
                continue
            seen.add(pid)
            results.append({"id": pid, "name": _safe_string_chatbot(row["name"])})
            if len(results) >= MAX_MATCHED_PRODUCTS:
                break

    logger.info(f"✅ FAISS matcher found {len(results)} products")
    return results


# ============ MAIN CHATBOT FUNCTION ============

def get_chatbot_response(user_query, top_k=5, similarity_threshold=0.3, session_id=None):
    """
    Main chatbot function - ONE LLM call total.

    Flow:
    1. FAISS semantic match (no LLM) → category-filtered candidates
    2. Batch stock lookup
    3. Enrich ONLY matched products
    4. Single LLM generation for the natural response
    """
    from services.ai_service import get_model, get_index, get_products_df
    
    model = get_model()
    index = get_index()
    df = get_products_df()
    
    if model is None or index is None or df is None:
        return "I'm having trouble connecting to my product database. Please try again later."
    
    llm_available = is_ollama_available() if USE_LLM else False
    
    try:
        if llm_available:
            # ====== STEP 1: FAISS semantic matching ======
            logger.info("🔍 Step 1: FAISS semantic matching...")
            matched_products = find_matching_products(user_query, df)
            
            if not matched_products:
                return "I couldn't find any products matching your query. Could you try different keywords?"
            
            # ====== STEP 2: Enrich ONLY matched products ======
            logger.info(f"🎯 Step 2: Enriching {len(matched_products)} products...")
            products_text = format_matched_products_with_enrichment(matched_products, df)
            
            # ====== STEP 3: Single LLM generation ======
            response_prompt = f"""You are ZamaAI, a friendly shopping assistant for Swat Products store.

The user asked: "{user_query}"

Here are the matching products from our store (THIS IS THE COMPLETE LIST):
{products_text}

CRITICAL RULES:
1. ONLY mention products from the list above. Never invent products.
2. Use the EXACT product name from the list.
3. List ALL products from the list — do not drop any, do not repeat any.
4. For each product, give: name, price, and stock status (In Stock ✅ / Out of Stock ❌).
5. Do NOT mention product IDs or use "Product X:" prefixes.
6. Do NOT suggest products from a different category than what the user asked for.
7. Keep the response SHORT: a one-line friendly intro, then a bullet-style list of the products (name — price — stock), then a one-line closing. Do NOT write long paragraphs describing each product.
8. Use emojis sparingly.

Response:"""
            
            response = ollama.generate(
                model=LLM_MODEL,
                prompt=response_prompt,
                options=LLM_OPTIONS,
            )
            return response['response'].strip()
        
        # ====== FALLBACK: no LLM → FAISS + templated text ======
        else:
            logger.info("LLM not available, using FAISS fallback")
            query_vector = model.encode([user_query]).astype("float32")
            search_k = min(top_k * 3, index.ntotal)
            distances, indices = index.search(query_vector, search_k)
            
            results = []
            for position, idx in enumerate(indices[0]):
                if idx < len(df):
                    product = df.iloc[idx]
                    similarity = float(1 / (1 + distances[0][position]))
                    
                    purpose_value = _safe_string_chatbot(product.get('purpose', ''))
                    description_value = _safe_string_chatbot(product.get('description', ''))
                    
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