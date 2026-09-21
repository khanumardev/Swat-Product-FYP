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


# ============ FORMAT PRODUCTS FOR MATCHING (FAST - NO ENRICHMENT) ============

def format_products_for_matching(df, max_products=50):
    """
    Format ALL products for LLM context with ORIGINAL descriptions (FAST - no enrichment).
    Includes ALL anti-hallucination rules + FEATURED marker for popularity queries.
    """
    products_text = ""
    for idx, p in df.head(max_products).iterrows():
        product_id = int(p['id'])
        product_name = _safe_string_chatbot(p['name'])
        category = _safe_string_chatbot(p['category'])
        purpose = _safe_string_chatbot(p.get('purpose', ''))
        description = _safe_string_chatbot(p.get('description', ''))
        price = float(p['price'])
        
        # Get FEATURED status safely
        featured_value = p.get('featured', False)
        is_featured = False
        try:
            if pd.notna(featured_value):
                is_featured = bool(featured_value)
        except Exception:
            is_featured = False
        
        # Get REAL-TIME stock from database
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
    
    # Add ALL anti-hallucination warnings
    products_text += """

⚠️⚠️⚠️ CRITICAL WARNING ⚠️⚠️⚠️
THIS IS THE COMPLETE AND EXHAUSTIVE LIST OF PRODUCTS IN THE STORE.
- There are NO OTHER products in this store.
- DO NOT invent, make up, or imagine any product that is not in this list.
- DO NOT use product names like "AudioMaster", "SoundWave", "TP-Link", "Archer AX20", "Queen size bed", or any other brand/product not listed above.
- If the user asks about a category and only ONE product exists, recommend ONLY that ONE product.
- If you mention a product that is not in this list, you are HALLUCINATING and this is STRICTLY FORBIDDEN.
- If you are unsure whether a product exists, say "I don't have that product in my store."
- ONLY recommend products from the list above.
- DO NOT list the SAME product TWICE. Each product should appear ONLY ONCE in your response.

⭐ FEATURED PRODUCTS INFO ⭐
- Products marked with "⭐ FEATURED" are the most popular/recommended products in the store.
- When users ask about "popular", "featured", "best", "top", "trending", or "recommended" products, return these FEATURED products."""
    
    return products_text


# ============ ENRICHED FORMATTING (ONLY FOR MATCHES) ============

def format_matched_products_with_enrichment(matched_products, df):
    """
    Format ONLY the matched products with ENRICHED descriptions.
    Lazy enrichment - only enriches 1-5 products instead of 15+.
    
    Args:
        matched_products: List of dicts with 'id' and 'name'
        df: Product DataFrame
    """
    from services.ai_service import get_enriched_description
    
    if not matched_products:
        return ""
    
    products_text = ""
    for item in matched_products:
        product_id = item['id']
        product_name = item['name']
        
        # Find the product in DataFrame
        product_rows = df[df['id'] == product_id]
        if len(product_rows) == 0:
            logger.warning(f"⚠️ Product ID {product_id} not found in DataFrame")
            continue
        
        p = product_rows.iloc[0]
        category = _safe_string_chatbot(p['category'])
        purpose = _safe_string_chatbot(p.get('purpose', ''))
        description = _safe_string_chatbot(p.get('description', ''))
        price = float(p['price'])
        
        # Get REAL-TIME stock
        real_stock = get_real_time_stock_for_chatbot(product_id)
        stock_status = "In Stock" if real_stock > 0 else "Out of Stock"
        stock_emoji = "✅" if real_stock > 0 else "❌"
        
        # Get ENRICHED description (lazy - only for matches)
        enriched_desc = get_enriched_description(
            product_id,
            product_name,
            category,
            purpose,
            description
        )
        
        # NO "Product X:" prefix
        products_text += f"""
- Name: {product_name}
- Category: {category}
- Price: Rs. {price:,.0f}
- Description: {enriched_desc}
- Purpose: {purpose if purpose else 'General'}
- Stock: {stock_status} {stock_emoji}
---"""
    
    return products_text


# ============ STEP 1: FIND MATCHING PRODUCTS (FAST - WITH ALL RULES) ============

def find_matching_products(user_query, df):
    """
    Step 1: Find matching products using FAST formatting (original descriptions).
    Returns list of dicts with 'id' and 'name' for VERIFIED matches.
    
    Includes synonym understanding, category rules, and POPULARITY handling.
    """
    products_text = format_products_for_matching(df)
    
    prompt = f"""You are an intelligent shopping assistant for Swat Products store.

Here are ALL the products available in the store (THIS IS THE COMPLETE LIST):
{products_text}

The user asked: "{user_query}"

⚠️⚠️⚠️ CRITICAL RULE - PRODUCT NAMES ⚠️⚠️⚠️
- ALWAYS use the EXACT "Name:" field value as the product name.
- NEVER use words from the "Description:" field as the product name.
- Example: If a product has:
    Name: Bed
    Description: It's a Queen size bed for newly married couples.
  The product name is "Bed" (NOT "Queen size bed").
- The user should always see the EXACT name from the "Name:" field.

CRITICAL RULES - YOU MUST FOLLOW THESE:
1. ONLY select products from the list above. NEVER invent products.
2. If the user asks for a SPECIFIC product (e.g., "GMMK Pro keyboard"):
   - Find that exact product if it exists
   - Return it even if it's out of stock
3. If the user asks for a CATEGORY (e.g., "phones", "gaming keyboard", "wifi router", "wireless headphones", "furniture"):
   - Find ALL matching products from the list
   - Include their stock status
   - DO NOT pick just one - return ALL that match
   - DO NOT INVENT additional products to make the list look longer!
4. If no products match, return: "No matching products found."
5. The list above is the ONLY source of products you can recommend.
6. DO NOT list the SAME product TWICE. Each product should appear only ONCE.

⚠️⚠️⚠️ SPECIAL CASE - POPULAR/FEATURED QUERIES ⚠️⚠️⚠️
If the user asks about:
- "popular" / "popular products" / "best sellers" / "trending"
- "featured" / "recommended" / "top picks"
- "what's popular" / "what do you recommend"
- "best products" / "top products"
- "what's hot" / "what's new"
- ANY query about popularity or recommendations without specifying a category

Then return ALL products marked with "⭐ FEATURED" from the list above.
If no featured products exist, return the 5-6 most expensive products as popular.
DO NOT invent any products.

⚠️⚠️⚠️ CRITICAL - SYNONYM AND CATEGORY UNDERSTANDING ⚠️⚠️⚠️
You MUST understand synonyms and related terms:
- "phone" / "smartphone" / "handset" / "mobile" → Iphone 17, Samsung S27 Ultra
- "gaming phone" / "phone for gaming" / "high-end phone" → Iphone 17
- "furniture" → Table, Ergonomic Office Chair, Coffee Table
- "office furniture" → Ergonomic Office Chair, Standing Desk
- "keyboard" / "typing device" / "mechanical keys" → GMMK Pro Keyboard
- "headphones" / "earphones" / "earbuds" / "wireless headphones" → Sony WH-1000XM5
- "laptop" / "computer" / "notebook" / "pc" → Gaming Laptop ASUS ROG
- "router" / "wifi" / "internet device" → PTCL Router
- "mouse" / "wireless mouse" → Logitech MX Master 3S
- "desk" / "table" → Standing Desk, Coffee Table
- "chair" / "office chair" → Ergonomic Office Chair
- "shawl" / "winter wear" → Traditional Swat Shawl
- "coat" / "jacket" / "winter coat" → Embroidered Winter Coat
- "shirt" / "top" / "casual shirt" → Premium Cotton Shirt
- "clutch" / "bag" / "handbag" → Traditional Embroidered Clutch
- "notebook" / "journal" / "diary" → Premium Leather Journal
- "gift" / "present" → Shawl, Coat, Clutch, Notebook
- "programming" / "coding" → Laptop, Keyboard, Mouse, Chair, Desk
- "gaming" → Laptop, Headphones, Router, Chair, Keyboard

⚠️⚠️⚠️ CRITICAL - DO NOT SUGGEST WRONG CATEGORIES ⚠️⚠️⚠️
- If the user asks for "furniture", ONLY return products with category "home" or named "Table"/"Chair"/"Desk"
- DO NOT suggest electronics for furniture queries
- If no furniture exists, return "No matching products found."
- If nothing matches, return "No matching products found." - DO NOT suggest random products

Your task:
1. UNDERSTAND what the user is looking for.
2. For POPULARITY queries, return ALL FEATURED products (⭐ FEATURED).
3. For CATEGORY queries, find ALL products in that category.
4. For FEATURE queries, find ALL products with that feature.
5. For SPECIFIC PRODUCT queries, find that exact product.
6. If NOTHING matches, return "No matching products found."

For EACH matching product, return its NAME and ID in this exact format:
Name: [EXACT Name from the "Name:" field] | ID: [product id]

Example output:
Name: Gaming Laptop ASUS ROG Strix G16 | ID: 1
Name: Wireless Bluetooth Headphones Sony WH-1000XM5 | ID: 2

If no products match, return: "No matching products found."

REMEMBER: 
- For POPULARITY queries, return ALL ⭐ FEATURED products.
- A keyboard is NOT headphones. Only return keyboards for keyboard queries.
- A router is NOT headphones. Only return routers for router queries.
- For "furniture", return table, chair, bed (NOT laptop, phone, headphones).
- LIST ALL MATCHING PRODUCTS, NOT JUST ONE!
- If only ONE product matches, return ONLY that ONE product.
- DO NOT LIST THE SAME PRODUCT TWICE!
- DO NOT INVENT PRODUCTS that don't exist in the list above!
- ALWAYS include both Name and ID.
- USE THE EXACT NAME from the "Name:" field, NOT from the description."""

    try:
        response = ollama.generate(model=LLM_MODEL, prompt=prompt)
        result = response['response'].strip()
        
        if "No matching products found" in result:
            return []
        
        # Parse Name | ID pairs
        matching_products = []
        seen_ids = set()
        
        for line in result.split('\n'):
            line = line.strip()
            
            match = re.search(r'Name:\s*(.+?)\s*\|\s*ID:\s*(\d+)', line)
            if match:
                returned_name = match.group(1).strip()
                product_id = int(match.group(2))
                
                if product_id in df['id'].values:
                    if product_id not in seen_ids:
                        actual_name = df[df['id'] == product_id].iloc[0]['name']
                        actual_name = _safe_string_chatbot(actual_name)
                        
                        if returned_name != actual_name:
                            logger.warning(f"⚠️ LLM used wrong name: '{returned_name}' instead of '{actual_name}' (ID: {product_id}). Using actual name.")
                        
                        matching_products.append({
                            "id": product_id,
                            "name": actual_name
                        })
                        seen_ids.add(product_id)
                else:
                    logger.warning(f"⚠️ LLM returned invalid product ID: {product_id} (not in database)")
        
        logger.info(f"✅ Found {len(matching_products)} VERIFIED matching products: {matching_products}")
        return matching_products
        
    except Exception as e:
        logger.error(f"Product matching error: {e}")
        return []


# ============ MAIN CHATBOT FUNCTION ============

def get_chatbot_response(user_query, top_k=5, similarity_threshold=0.3, session_id=None):
    """
    Main chatbot function - OPTIMIZED with lazy enrichment + ALL original rules.
    
    Flow:
    1. Find matching products using FAST formatting (original descriptions) + ALL rules
    2. Verify product IDs exist in database
    3. Enrich ONLY matching products (1-5 products instead of 15+)
    4. Generate response with enriched descriptions + real-time stock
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
            # ====== STEP 1: Find matching products (FAST - no enrichment) ======
            logger.info("🔍 Step 1: Finding matching products (fast, no enrichment)...")
            matched_products = find_matching_products(user_query, df)
            
            if not matched_products:
                return "I couldn't find any products matching your query. Could you try different keywords?"
            
            # ====== STEP 2: Enrich ONLY matching products ======
            logger.info(f"🎯 Step 2: Enriching only {len(matched_products)} matching products...")
            products_text = format_matched_products_with_enrichment(matched_products, df)
            
            # ====== STEP 3: Generate response with ALL rules ======
            response_prompt = f"""You are ZamaAI, a friendly shopping assistant for Swat Products store.

The user asked: "{user_query}"

Here are the matching products from our store (THIS IS THE COMPLETE LIST):
{products_text}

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

⚠️⚠️⚠️ CRITICAL - STAY ON TOPIC ⚠️⚠️⚠️
- If the user asked for "furniture", ONLY mention furniture products from the list.
- DO NOT suggest electronics, phones, or other unrelated products.
- If the list above contains ONLY products that are NOT what the user asked for, say: "I don't have that product in my store."
- DO NOT try to "help by suggesting something similar" if it's a completely different category.
- Example: If user asks for furniture and only electronics are in the list, say "I don't have furniture in my store."

⚠️⚠️⚠️ CRITICAL RULE - PRODUCT NAMES ⚠️⚠️⚠️
- When mentioning products, ALWAYS use the EXACT "Name" from the list above.
- NEVER replace the product name with words from the description.

⚠️⚠️⚠️ CRITICAL RULE - NO IDS OR PREFIXES ⚠️⚠️⚠️
- NEVER mention product IDs in your response (e.g., "Product 6", "ID: 12", etc.)
- NEVER use "Product X:" prefix when mentioning products.
- ONLY use the product's Name when referring to it.
- Example: Say "Wireless Headphones - Rs. 45,000 ✅ In Stock" NOT "Product 6: Wireless Headphones"
- The user should NOT see any numeric IDs or "Product" prefixes.

Generate a natural, conversational response:
1. Be friendly and helpful
2. Start by acknowledging what the user is looking for
3. List ALL matching products with their price and stock status
4. Use ONLY the product name (no IDs, no "Product X" prefixes)
5. If there are multiple options, help the user decide by highlighting differences
6. If there's only ONE product, mention just that ONE product
7. Keep it concise (3-5 sentences)
8. Use emojis occasionally

Response:"""
            
            response = ollama.generate(model=LLM_MODEL, prompt=response_prompt)
            return response['response'].strip()
        
        # ====== FALLBACK: If LLM is not available, use FAISS ======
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