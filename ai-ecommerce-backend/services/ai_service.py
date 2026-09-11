import os
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

import pandas as pd
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
import logging
from datetime import datetime
from collections import defaultdict
import hashlib
import ollama

logger = logging.getLogger(__name__)


LLM_MODEL = "llama3.2:3b"


_model = None
_index = None
_df = None
_models_path = None


_enriched_description_cache = {}


def load_ai_models():
    """Load FAISS index, metadata, and SBERT model at startup"""
    global _model, _index, _df, _models_path
    
    try:
        
        base_path = os.path.dirname(os.path.dirname(__file__))
        _models_path = os.path.join(base_path, 'ai_models')
        
        
        latest_index = os.path.join(_models_path, 'product_index_latest.faiss')
        latest_metadata = os.path.join(_models_path, 'product_metadata_latest.csv')
        
        if os.path.exists(latest_index) and os.path.exists(latest_metadata):
            index_path = latest_index
            metadata_path = latest_metadata
            logger.info("Loading latest retrained models")
        else:
            
            index_path = os.path.join(_models_path, 'product_index_real.faiss')
            metadata_path = os.path.join(_models_path, 'product_metadata_real.csv')
            logger.info("Loading base real models")
        
        if not os.path.exists(index_path):
            logger.error(f"FAISS index not found at {index_path}")
            return False
        
        _index = faiss.read_index(index_path)
        logger.info(f"✅ FAISS index loaded: {_index.ntotal} vectors")
        
        if not os.path.exists(metadata_path):
            logger.error(f"Metadata not found at {metadata_path}")
            return False
        
        _df = pd.read_csv(metadata_path)
        logger.info(f"✅ Product metadata loaded: {len(_df)} products")
        
        
        if _model is None:
            _model = SentenceTransformer("all-MiniLM-L6-v2")
            logger.info("✅ SBERT model loaded successfully")
        
        return True
        
    except Exception as e:
        logger.error(f"Failed to load AI models: {str(e)}")
        return False


def retrain_ai_models():
    """Regenerate FAISS index and metadata with current products from database"""
    global _model, _index, _df, _models_path
    
    try:
        from app import app, db
        from models.product import Product
        
        logger.info("🔄 Starting AI model retraining...")
        
        with app.app_context():
            
            products = Product.query.all()
            
            if len(products) == 0:
                logger.error("No products found to retrain")
                return False
            
            logger.info(f"📊 Found {len(products)} products in database")
            
            
            product_data = []
            texts = []
            
            for p in products:
                combined_text = f"{p.name} {p.category} {p.description or ''} {p.purpose or ''}".strip()
                texts.append(combined_text)
                
                product_data.append({
                    "id": p.id,
                    "name": p.name,
                    "category": p.category,
                    "description": p.description or "",
                    "purpose": p.purpose or "",
                    "price": p.price,
                    "stock": p.stock,
                    "image_url": p.image_url or "",
                    "combined_text": combined_text
                })
            
            
            new_df = pd.DataFrame(product_data)
            
            
            logger.info("📝 Generating embeddings for all products...")
            new_embeddings = _model.encode(texts, show_progress_bar=True)
            new_embeddings = np.array(new_embeddings).astype("float32")
            
            
            dimension = new_embeddings.shape[1]
            new_index = faiss.IndexFlatL2(dimension)
            new_index.add(new_embeddings)
            
            
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_index = os.path.join(_models_path, f'product_index_{timestamp}.faiss')
            backup_metadata = os.path.join(_models_path, f'product_metadata_{timestamp}.csv')
            
            faiss.write_index(new_index, backup_index)
            new_df.to_csv(backup_metadata, index=False)
            logger.info(f"📁 Backup saved: {backup_index}")
            
            
            latest_index = os.path.join(_models_path, 'product_index_latest.faiss')
            latest_metadata = os.path.join(_models_path, 'product_metadata_latest.csv')
            
            faiss.write_index(new_index, latest_index)
            new_df.to_csv(latest_metadata, index=False)
            
            
            _index = new_index
            _df = new_df
            
            logger.info(f"✅ AI model retrained successfully with {len(product_data)} products")
            return len(product_data)
            
    except Exception as e:
        logger.error(f"Retraining failed: {str(e)}")
        return False


def get_model():
    return _model


def get_index():
    return _index


def get_products_df():
    return _df




def _safe_string(value):
    """Safely convert any value to string, handling None and NaN"""
    if value is None:
        return ""
    if pd.isna(value):
        return ""
    return str(value)




def get_enriched_description(product_id, product_name, category, purpose, current_description):
    """
    Get an enriched description for a product using LLM.
    - Only enriches if description is weak (< 50 chars)
    - Uses LLM to understand and enrich naturally
    - Caches results for performance
    - NEVER hallucinates - only uses product data
    """
    
    product_name = _safe_string(product_name)
    category = _safe_string(category)
    purpose = _safe_string(purpose)
    current_description = _safe_string(current_description)
    
    logger.info(f"🔍 Enriching description for: {product_name} (ID: {product_id})")
    logger.info(f"   Current description: '{current_description}' (length: {len(current_description)})")
    
    
    if len(current_description) > 50:
        logger.info(f"   ✅ Description already good, skipping enrichment")
        return current_description
    
    
    cache_key = f"{product_id}_{hashlib.md5(current_description.encode()).hexdigest()}"
    if cache_key in _enriched_description_cache:
        logger.info(f"   ✅ Using cached enriched description")
        return _enriched_description_cache[cache_key]
    
    
    if not current_description or len(current_description.strip()) < 5:
        enriched = f"{product_name} - A quality {category} product."
        _enriched_description_cache[cache_key] = enriched
        return enriched
    
    
    logger.info(f"   🔄 Generating enriched description using LLM...")
    enriched = _generate_enriched_description_with_llm(
        product_name, category, purpose, current_description
    )
    
    
    _enriched_description_cache[cache_key] = enriched
    logger.info(f"   ✅ Enriched description: '{enriched[:100]}...'")
    return enriched


def _generate_enriched_description_with_llm(product_name, category, purpose, current_description):
    """
    Use LLM to naturally enrich the description.
    The LLM ONLY uses the product name, category, and purpose.
    NO hallucination - it only describes what's given.
    """
    
    context_parts = []
    
    
    context_parts.append(f"Product: {product_name}")
    
    
    if category and category.strip():
        context_parts.append(f"Category: {category}")
    
    
    if purpose and purpose.strip():
        context_parts.append(f"Purpose: {purpose}")
    
    
    if current_description and current_description.strip():
        context_parts.append(f"Current Description: {current_description}")
    
    context = "\n".join(context_parts)
    
    prompt = f"""You are a helpful assistant that improves product descriptions.

Here is the product information:
{context}

Your task:
1. Write a better, more descriptive version of this product description.
2. ONLY use the information provided above. Do NOT add any new features or specifications.
3. If the current description is very short, expand it naturally using the product name, category, and purpose.
4. Keep it factual and concise (2-3 sentences).
5. Do NOT add any information that is not mentioned above.
6. Do NOT invent features, specifications, or use cases.

Better Description (2-3 sentences, factual, using ONLY the information above):"""

    try:
        response = ollama.generate(model=LLM_MODEL, prompt=prompt)
        if response and response['response']:
            enriched = response['response'].strip()
            
            if len(enriched) > len(current_description):
                logger.info(f"✅ LLM enriched description for: {product_name}")
                return enriched
    except Exception as e:
        logger.error(f"LLM enrichment failed: {e}")
    
    
    if len(current_description) < 10:
        return f"{product_name} - A quality {category} product."
    
    return current_description




def get_real_time_product_details(product_id):
    """
    Fetch latest stock and image_url from database in real-time.
    This ensures stock is always accurate even after purchases.
    """
    try:
        from app import app
        from models.product import Product
        
        with app.app_context():
            product = Product.query.get(product_id)
            if product:
                return {
                    "stock": product.stock or 0,
                    "image_url": product.image_url or ""
                }
    except Exception as e:
        logger.error(f"Failed to fetch real-time product details for {product_id}: {e}")
    
    return {"stock": 0, "image_url": ""}


def get_real_time_stock(product_id):
    """Get real-time stock for a single product"""
    details = get_real_time_product_details(product_id)
    return details["stock"]


def get_real_time_image(product_id):
    """Get real-time image_url for a single product"""
    details = get_real_time_product_details(product_id)
    return details["image_url"]




def semantic_search(query, top_k=5):
    """Search for products similar to the query text"""
    if _model is None or _index is None or _df is None:
        logger.error("AI models not loaded")
        return []
    
    try:
        query_vector = _model.encode([query]).astype("float32")
        distances, indices = _index.search(query_vector, top_k)
        
        results = []
        for position, idx in enumerate(indices[0]):
            if idx < len(_df):
                product = _df.iloc[idx]
                
                purpose_value = _safe_string(product.get('purpose', ''))
                description_value = _safe_string(product.get('description', ''))
                
                
                real_time = get_real_time_product_details(int(product['id']))
                stock_value = real_time["stock"]
                image_url = real_time["image_url"] or _safe_string(product.get('image_url', ''))
                
                
                enriched_desc = get_enriched_description(
                    int(product['id']),
                    product['name'],
                    product['category'],
                    product.get('purpose', ''),
                    description_value
                )
                
                results.append({
                    "id": int(product['id']),
                    "name": str(product['name']),
                    "category": str(product['category']),
                    "description": enriched_desc,
                    "price": float(product['price']),
                    "purpose": purpose_value,
                    "stock": stock_value,
                    "image_url": image_url,
                    "similarity_score": float(1 / (1 + distances[0][position]))
                })
        
        return results
        
    except Exception as e:
        logger.error(f"Semantic search error: {str(e)}")
        return []


def get_similar_products(product_id, top_k=4):
    """Find products similar to a given product"""
    if _df is None or _index is None or _model is None:
        return []
    
    try:
        product_row = _df[_df['id'] == product_id]
        if len(product_row) == 0:
            return []
        
        product_idx = product_row.index[0]
        product_text = product_row.iloc[0]['combined_text']
        product_vector = _model.encode([product_text]).astype("float32")
        
        distances, indices = _index.search(product_vector, top_k + 1)
        
        results = []
        for idx in indices[0]:
            if idx != product_idx and idx < len(_df):
                product = _df.iloc[idx]
                
                purpose_value = _safe_string(product.get('purpose', ''))
                description_value = _safe_string(product.get('description', ''))
                
                
                real_time = get_real_time_product_details(int(product['id']))
                stock_value = real_time["stock"]
                image_url = real_time["image_url"] or _safe_string(product.get('image_url', ''))
                
                
                enriched_desc = get_enriched_description(
                    int(product['id']),
                    product['name'],
                    product['category'],
                    product.get('purpose', ''),
                    description_value
                )
                
                results.append({
                    "id": int(product['id']),
                    "name": str(product['name']),
                    "category": str(product['category']),
                    "description": enriched_desc,
                    "price": float(product['price']),
                    "purpose": purpose_value,
                    "stock": stock_value,
                    "image_url": image_url
                })
        
        return results[:top_k]
        
    except Exception as e:
        logger.error(f"Similar products error: {str(e)}")
        return []


def cold_start_recommendations(top_k=6):
    """Recommend popular/featured products for new users"""
    if _df is None:
        return []
    
    try:
        
        recommended = _df.sort_values(by='price', ascending=False).head(top_k)
        
        results = []
        for _, product in recommended.iterrows():
            
            purpose_value = _safe_string(product.get('purpose', ''))
            description_value = _safe_string(product.get('description', ''))
            
            
            real_time = get_real_time_product_details(int(product['id']))
            stock_value = real_time["stock"]
            image_url = real_time["image_url"] or _safe_string(product.get('image_url', ''))
            
            
            enriched_desc = get_enriched_description(
                int(product['id']),
                product['name'],
                product['category'],
                product.get('purpose', ''),
                description_value
            )
            
            results.append({
                "id": int(product['id']),
                "name": str(product['name']),
                "category": str(product['category']),
                "description": enriched_desc,
                "price": float(product['price']),
                "purpose": purpose_value,
                "stock": stock_value,
                "image_url": image_url
            })
        
        return results
        
    except Exception as e:
        logger.error(f"Cold start recommendations error: {str(e)}")
        return []


def get_user_interactions(user_id):
    """
    Fetch all user interactions from existing database tables with weights.
    Returns a dictionary of product_id -> weighted_score
    
    Weights:
    - Purchased: 1.0 (highest - user committed money)
    - Cart: 0.7 (strong intent to buy)
    - Wishlist: 0.6 (explicit interest)
    - Thumbs Up Rating: 0.5 (positive feedback)
    """
    from extensions import db
    from models.cart import Cart
    from models.wishlist import Wishlist
    from models.order import Order, OrderItem
    from models.rating import Rating
    
    
    WEIGHTS = {
        'purchased': 1.0,
        'cart': 0.7,
        'wishlist': 0.6,
        'rated_up': 0.5
    }
    
    interactions = defaultdict(float)
    
    try:
        
        purchased_products = db.session.query(OrderItem.product_id).join(
            Order, Order.id == OrderItem.order_id
        ).filter(Order.user_id == user_id).distinct().all()
        
        for (product_id,) in purchased_products:
            interactions[product_id] += WEIGHTS['purchased']
        
        logger.info(f"✅ Found {len(purchased_products)} purchased products for user {user_id}")
        
        
        cart_products = db.session.query(Cart.product_id).filter(
            Cart.user_id == user_id
        ).distinct().all()
        
        for (product_id,) in cart_products:
            interactions[product_id] += WEIGHTS['cart']
        
        logger.info(f"✅ Found {len(cart_products)} cart products for user {user_id}")
        
        
        wishlist_products = db.session.query(Wishlist.product_id).filter(
            Wishlist.user_id == user_id
        ).distinct().all()
        
        for (product_id,) in wishlist_products:
            interactions[product_id] += WEIGHTS['wishlist']
        
        logger.info(f"✅ Found {len(wishlist_products)} wishlist products for user {user_id}")
        
        
        rated_up_products = db.session.query(Rating.product_id).filter(
            Rating.user_id == user_id,
            Rating.vote == 1
        ).distinct().all()
        
        for (product_id,) in rated_up_products:
            interactions[product_id] += WEIGHTS['rated_up']
        
        logger.info(f"✅ Found {len(rated_up_products)} thumbs-up ratings for user {user_id}")
        
        return dict(interactions)
        
    except Exception as e:
        logger.error(f"Error fetching user interactions: {str(e)}")
        return {}


def get_personalized_recommendations(user_id, top_k=6):
    """
    Generate personalized product recommendations based on user behavior.
    
    ALGORITHM:
    1. Get all products user has interacted with (purchased, cart, wishlist, rated up)
    2. For each interacted product, find similar products using FAISS
    3. Accumulate weighted scores for candidate products
       Score = sum_over_interactions( interaction_weight × similarity )
    4. Remove products user already interacted with
    5. Sort by score and return top_k recommendations
    """
    global _df, _index, _model
    
    
    if _df is None or _index is None or _model is None:
        logger.error("AI models not loaded for personalized recommendations")
        return cold_start_recommendations(top_k)
    
    try:
        
        interactions = get_user_interactions(user_id)
        
        
        if not interactions:
            logger.info(f"No interactions found for user {user_id}, using cold-start recommendations")
            return cold_start_recommendations(top_k)
        
        logger.info(f"📊 Processing {len(interactions)} interacted products for user {user_id}")
        
        
        candidate_scores = defaultdict(float)
        
        
        for interacted_product_id, weight in interactions.items():
            
            product_rows = _df[_df['id'] == interacted_product_id]
            if len(product_rows) == 0:
                logger.warning(f"Product {interacted_product_id} not found in FAISS index")
                continue
            
            product_text = product_rows.iloc[0]['combined_text']
            
            
            product_vector = _model.encode([product_text]).astype("float32")
            
            
            similar_count = min(15, _index.ntotal)
            distances, indices = _index.search(product_vector, similar_count)
            
            
            for position, idx in enumerate(indices[0]):
                if idx >= len(_df):
                    continue
                    
                similar_product = _df.iloc[idx]
                similar_product_id = int(similar_product['id'])
                
                
                if similar_product_id == interacted_product_id:
                    continue
                
                
                
                similarity = float(1 / (1 + distances[0][position]))
                
                
                contribution = weight * similarity
                
                candidate_scores[similar_product_id] += contribution
        
        
        for interacted_product_id in interactions.keys():
            if interacted_product_id in candidate_scores:
                del candidate_scores[interacted_product_id]
        
        
        sorted_candidates = sorted(candidate_scores.items(), key=lambda x: x[1], reverse=True)
        
        
        top_candidate_ids = [pid for pid, _ in sorted_candidates[:top_k]]
        
        
        results = []
        for product_id in top_candidate_ids:
            product_rows = _df[_df['id'] == product_id]
            if len(product_rows) > 0:
                product = product_rows.iloc[0]
                
                purpose_value = _safe_string(product.get('purpose', ''))
                description_value = _safe_string(product.get('description', ''))
                
                
                real_time = get_real_time_product_details(int(product['id']))
                stock_value = real_time["stock"]
                image_url = real_time["image_url"] or _safe_string(product.get('image_url', ''))
                
                
                enriched_desc = get_enriched_description(
                    int(product['id']),
                    product['name'],
                    product['category'],
                    product.get('purpose', ''),
                    description_value
                )
                
                results.append({
                    "id": int(product['id']),
                    "name": str(product['name']),
                    "category": str(product['category']),
                    "description": enriched_desc,
                    "price": float(product['price']),
                    "purpose": purpose_value,
                    "stock": stock_value,
                    "image_url": image_url,
                    "recommendation_score": round(candidate_scores[product_id], 4)
                })
        
        
        if len(results) < top_k:
            logger.info(f"Only found {len(results)} personalized recs, supplementing with cold-start")
            cold_start_recs = cold_start_recommendations(top_k - len(results))
            
            existing_ids = {r['id'] for r in results}
            for rec in cold_start_recs:
                if rec['id'] not in existing_ids:
                    rec['recommendation_score'] = 0.0
                    results.append(rec)
                    if len(results) >= top_k:
                        break
        
        logger.info(f"✅ Generated {len(results)} personalized recommendations for user {user_id}")
        return results[:top_k]
        
    except Exception as e:
        logger.error(f"Error generating personalized recommendations: {str(e)}")
        
        return cold_start_recommendations(top_k)