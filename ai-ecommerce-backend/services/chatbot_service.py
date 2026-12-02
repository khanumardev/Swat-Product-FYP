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

LLM_OPTIONS = {
    "temperature": 0.3,
    "num_predict": 400,
    "num_ctx": 2048,
}

FAISS_SIMILARITY_THRESHOLD = 0.32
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


def get_stock_map(product_ids, df=None):
    """
    Fetch stock for MANY products in ONE query. Returns {id: stock}.
    Falls back to the DataFrame's stock column if the DB query fails or returns empty.
    """
    if not product_ids:
        return {}
    try:
        from app import app
        from models.product import Product
        with app.app_context():
            rows = Product.query.filter(
                Product.id.in_(product_ids)
            ).with_entities(Product.id, Product.stock).all()
            result = {int(pid): int(stock or 0) for pid, stock in rows}
            if result:
                return result
            logger.warning(f"⚠️ get_stock_map returned empty for {product_ids}")
    except Exception as e:
        logger.error(f"Failed to batch-fetch stock: {e}")

    # Fallback: use the DataFrame's stock column
    if df is not None and "stock" in df.columns:
        fallback = {}
        for pid in product_ids:
            rows = df[df["id"] == pid]
            if len(rows) > 0:
                try:
                    fallback[int(pid)] = int(rows.iloc[0]["stock"] or 0)
                except (ValueError, TypeError):
                    fallback[int(pid)] = 0
        logger.info(f"🔄 Used DataFrame fallback for {len(fallback)} products")
        return fallback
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
    
    # Batched stock query — with DataFrame fallback if DB query fails
    stock_map = get_stock_map([item['id'] for item in matched_products], df=df)
    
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


# ============ STEP 1: FIND MATCHING PRODUCTS (FAISS SEMANTIC + PRICE + COUNT FILTER) ============

INTENT_CATEGORY_FILTER = {
    "accessory":   {"accessories", "accessory", "peripheral", "peripherals"},
    "accessories": {"accessories", "accessory", "peripheral", "peripherals"},
    "peripheral":  {"accessories", "accessory", "peripheral", "peripherals"},
    "peripherals": {"accessories", "accessory", "peripheral", "peripherals"},
    "furniture":   {"home", "furniture", "office"},
    "clothing":    {"clothing", "fashion", "apparel", "wearable"},
    "electronics": {"electronics"},
}

POPULARITY_KEYWORDS = {
    "popular", "best seller", "bestseller", "trending", "featured",
    "recommended", "top pick", "top picks", "best products", "top products",
    "what's hot", "whats hot", "what's new", "whats new", "recommend",
}

_PRICE_UNDER_PATTERNS = [
    re.compile(
        r"(?:under|below|less\s+than|cheaper\s+than|within|max|maximum|up\s+to|upto)\s*(?:rs\.?\s*)?(\d[\d,]*)",
        re.IGNORECASE,
    ),
    re.compile(r"(\d[\d,]*)\s*(?:or\s+less|or\s+below|max|maximum)", re.IGNORECASE),
    re.compile(
        r"(?:under|below|less\s+than|cheaper\s+than|within|max|up\s+to|upto)\s*(?:rs\.?\s*)?(\d[\d,]*)\s*(?:rs|rupees)?",
        re.IGNORECASE,
    ),
]

_PRICE_OVER_PATTERNS = [
    re.compile(
        r"(?:over|above|more\s+than|greater\s+than|at\s+least|min|minimum)\s*(?:rs\.?\s*)?(\d[\d,]*)",
        re.IGNORECASE,
    ),
    re.compile(r"(\d[\d,]*)\s*(?:or\s+more|or\s+above)", re.IGNORECASE),
]

# ---- NEW: Count constraint patterns ("one product", "a single item", "two picks", etc.) ----
_COUNT_WORDS = {
    "one": 1, "single": 1, "1": 1,
    "two": 2, "2": 2, "a couple": 2, "couple": 2,
    "three": 3, "3": 3,
    "four": 4, "4": 4,
    "five": 5, "5": 5,
}

_COUNT_PATTERNS = [
    # "one product", "a single item", "just one option", "single pick"
    re.compile(
        r"\b(?:just\s+)?(one|single|two|three|four|five|couple|a\s+couple)\b\s*(?:[a-z]+\s+){0,3}(?:product|item|option|pick|recommendation)",
        re.IGNORECASE,
    ),
    # "give me 1", "show me 2 products" — digit form
    re.compile(
        r"\b(?:give\s+me|show\s+me|recommend\s+me|show|recommend|give)\s+(\d+)\b",
        re.IGNORECASE,
    ),
    # "top 3 products", "top 5 picks"
    re.compile(
        r"\btop\s+(\d+)\b",
        re.IGNORECASE,
    ),
]


def _parse_count_constraint(user_query):
    """
    Return an integer count if the query explicitly asks for a specific number
    of products (e.g., "one product", "top 3 picks", "show me 2 options").
    Returns None if no count constraint is present.
    """
    q = user_query.lower()

    # Try "one product" / "single item" style patterns
    for pattern in _COUNT_PATTERNS:
        match = pattern.search(q)
        if match:
            token = match.group(1).strip().lower()
            if token in _COUNT_WORDS:
                count = _COUNT_WORDS[token]
                logger.info(f"🔢 Count constraint detected: {count} (from '{match.group(0)}')")
                return count
            # digit form
            try:
                count = int(token)
                if 1 <= count <= 10:
                    logger.info(f"🔢 Count constraint detected: {count} (from '{match.group(0)}')")
                    return count
            except ValueError:
                continue

    return None


def _parse_price_constraint(user_query):
    min_price = None
    max_price = None

    for pattern in _PRICE_UNDER_PATTERNS:
        match = pattern.search(user_query)
        if match:
            try:
                max_price = float(match.group(1).replace(",", ""))
                break
            except ValueError:
                continue

    if max_price is None:
        for pattern in _PRICE_OVER_PATTERNS:
            match = pattern.search(user_query)
            if match:
                try:
                    min_price = float(match.group(1).replace(",", ""))
                    break
                except ValueError:
                    continue

    return (min_price, max_price)


def _detect_allowed_categories(user_query):
    q = user_query.lower()
    for intent, cats in INTENT_CATEGORY_FILTER.items():
        if intent in q:
            return cats
    return None


def _faiss_search(user_query, df, top_k):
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
    if df is None or len(df) == 0:
        return []

    query_lower = user_query.lower().strip()

    # ---- Price constraint ----
    min_price, max_price = _parse_price_constraint(user_query)
    working_df = df
    if min_price is not None or max_price is not None:
        mask = pd.Series([True] * len(df), index=df.index)
        if min_price is not None:
            mask &= (df["price"] >= min_price)
        if max_price is not None:
            mask &= (df["price"] <= max_price)
        working_df = df[mask].copy()
        logger.info(
            f"💰 Price constraint applied "
            f"(min={min_price}, max={max_price}). "
            f"{len(working_df)}/{len(df)} products pass."
        )
        if len(working_df) == 0:
            logger.info("⚠️ No products pass the price constraint.")
            return []

    # ---- NEW: Count constraint ----
    count_limit = _parse_count_constraint(user_query)

    # Popularity intent (respects price filter)
    if any(kw in query_lower for kw in POPULARITY_KEYWORDS):
        if "featured" in working_df.columns:
            featured_df = working_df[working_df["featured"].fillna(False).astype(bool)]
            if len(featured_df) > 0:
                limit = count_limit if count_limit is not None else MAX_MATCHED_PRODUCTS
                return [
                    {"id": int(r["id"]), "name": _safe_string_chatbot(r["name"])}
                    for _, r in featured_df.head(limit).iterrows()
                ]
        top = working_df.sort_values(by="price", ascending=False).head(MAX_MATCHED_PRODUCTS)
        limit = count_limit if count_limit is not None else MAX_MATCHED_PRODUCTS
        top = top.head(limit)
        return [
            {"id": int(r["id"]), "name": _safe_string_chatbot(r["name"])}
            for _, r in top.iterrows()
        ]

    allowed_categories = _detect_allowed_categories(user_query)
    candidates = _faiss_search(user_query, working_df, MAX_MATCHED_PRODUCTS)

    results, seen = [], set()
    for similarity, row in candidates:
        if similarity < FAISS_SIMILARITY_THRESHOLD:
            continue
        category = _safe_string_chatbot(row.get("category")).lower()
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

    # Price post-filter (defence in depth)
    if results and (min_price is not None or max_price is not None):
        before = len(results)
        kept = []
        for r in results:
            row_match = df[df["id"] == r["id"]]
            if len(row_match) == 0:
                continue
            price = float(row_match.iloc[0]["price"])
            if min_price is not None and price < min_price:
                continue
            if max_price is not None and price > max_price:
                continue
            kept.append(r)
        results = kept
        if len(results) != before:
            logger.info(f"✂️ Post-filter removed {before - len(results)} out-of-range product(s)")

    # Category fallback if empty (only when no price/count filter is active)
    if not results and allowed_categories is not None and min_price is None and max_price is None and count_limit is None:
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

    # ---- NEW: Apply count constraint (defence in depth — truncate after all other filters) ----
    if count_limit is not None and results:
        before = len(results)
        results = results[:count_limit]
        if len(results) != before:
            logger.info(f"🔢 Count constraint truncated {before} → {len(results)} product(s)")

    logger.info(f"✅ FAISS matcher found {len(results)} products")
    return results


# ============ MAIN CHATBOT FUNCTION ============

def get_chatbot_response(user_query, top_k=5, similarity_threshold=0.3, session_id=None):
    from services.ai_service import get_model, get_index, get_products_df
    
    model = get_model()
    index = get_index()
    df = get_products_df()
    
    if model is None or index is None or df is None:
        return "I'm having trouble connecting to my product database. Please try again later."
    
    llm_available = is_ollama_available() if USE_LLM else False
    
    try:
        if llm_available:
            logger.info("🔍 Step 1: FAISS semantic matching...")
            matched_products = find_matching_products(user_query, df)
            
            if not matched_products:
                min_price, max_price = _parse_price_constraint(user_query)
                if max_price is not None or min_price is not None:
                    if max_price is not None:
                        return f"I couldn't find any products under Rs. {max_price:,.0f} in my store right now."
                    return f"I couldn't find any products over Rs. {min_price:,.0f} in my store right now."
                return "I couldn't find any products matching your query. Could you try different keywords?"
            
            logger.info(f"🎯 Step 2: Enriching {len(matched_products)} products...")
            products_text = format_matched_products_with_enrichment(matched_products, df)
            
            # NEW: Dynamic rule based on whether a count constraint was applied
            count_limit = _parse_count_constraint(user_query)
            if count_limit is not None:
                count_rule = (
                    f"3. The user asked for a specific number of products (maximum {count_limit}). "
                    f"List ONLY the products provided above — do not add or invent more. "
                    f"If more than {count_limit} are listed above (should not happen), mention only the first {count_limit}."
                )
            else:
                count_rule = (
                    "3. List ALL products from the list — do not drop any, do not repeat any."
                )
            
            response_prompt = f"""You are ZamaAI, a friendly shopping assistant for Swat Products store.

The user asked: "{user_query}"

Here are the matching products from our store (THIS IS THE COMPLETE LIST):
{products_text}

CRITICAL RULES:
1. ONLY mention products from the list above. Never invent products.
2. Use the EXACT product name from the list.
{count_rule}
4. For each product, copy the EXACT stock status from the context above. If the context says "In Stock ✅", write "In Stock ✅". If it says "Out of Stock ❌", write "Out of Stock ❌". NEVER change, invert, or guess stock status. Never write "Out of Stock" if the context shows "In Stock", and vice versa.
5. Do NOT mention product IDs or use "Product X:" prefixes.
6. Do NOT suggest products from a different category than what the user asked for.
7. Keep the response SHORT: a one-line friendly intro, then a bullet-style list of the products (name — price — stock), then a one-line closing. Do NOT write long paragraphs describing each product.
8. Use emojis sparingly.
9. If the user asked for a specific number (e.g., "one", "single", "top 3"), honor that count exactly — do NOT list more products than requested.

Response:"""
            
            response = ollama.generate(
                model=LLM_MODEL,
                prompt=response_prompt,
                options=LLM_OPTIONS,
            )
            return response['response'].strip()
        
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
            
            results = sorted(results, key=lambda x: x['similarity'], reverse=True)
            count_limit = _parse_count_constraint(user_query)
            results = results[:count_limit] if count_limit is not None else results[:top_k]
            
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