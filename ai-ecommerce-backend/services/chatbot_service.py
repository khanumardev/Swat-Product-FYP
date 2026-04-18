import logging
import pandas as pd
import numpy as np
from collections import defaultdict

logger = logging.getLogger(__name__)


def get_chatbot_response(user_query, top_k=3, similarity_threshold=0.3):
    """
    Generate a natural language response for the chatbot based on semantic search.
    
    Args:
        user_query: The user's question or search query
        top_k: Number of products to return
        similarity_threshold: Minimum similarity score (0-1) to include a product
    
    Returns:
        String response for the chatbot
    """
    from services.ai_service import get_model, get_index, get_products_df
    
    model = get_model()
    index = get_index()
    df = get_products_df()
    
    # Check if AI models are loaded
    if model is None or index is None or df is None:
        logger.error("AI models not loaded for chatbot")
        return "I'm having trouble connecting to my product database. Please try again later."
    
    try:
        # Encode the user's query
        query_vector = model.encode([user_query]).astype("float32")
        
        # Search for similar products (get more than needed for filtering)
        search_k = min(top_k * 3, index.ntotal)
        distances, indices = index.search(query_vector, search_k)
        
        # Collect results with similarity scores
        results = []
        for position, idx in enumerate(indices[0]):
            if idx < len(df):
                product = df.iloc[idx]
                
                # Calculate similarity score (0 to 1, higher is better)
                # Using cosine similarity approximation: 1 / (1 + distance)
                similarity = float(1 / (1 + distances[0][position]))
                
                # Handle NaN values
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
        
        # Sort by similarity and take top_k
        results = sorted(results, key=lambda x: x['similarity'], reverse=True)[:top_k]
        
        if not results:
            return get_fallback_response(user_query)
        
        # Generate natural language response
        response = generate_natural_response(user_query, results)
        
        return response
        
    except Exception as e:
        logger.error(f"Chatbot error: {str(e)}")
        return "I'm sorry, I encountered an error while searching for products. Please try again."


def generate_natural_response(user_query, products):
    """
    Generate a natural language response based on search results.
    """
    if len(products) == 0:
        return get_fallback_response(user_query)
    
    # Detect query intent
    query_lower = user_query.lower()
    
    # Price-related queries
    if any(word in query_lower for word in ['price', 'cost', 'how much', 'expensive', 'cheap']):
        return generate_price_response(products)
    
    # Comparison queries
    elif any(word in query_lower for word in ['compare', 'difference', 'vs', 'versus']):
        return generate_comparison_response(products)
    
    # Best/recommendation queries
    elif any(word in query_lower for word in ['best', 'recommend', 'suggest', 'top']):
        return generate_recommendation_response(products, query_lower)
    
    # General search
    else:
        return generate_search_response(products)


def generate_price_response(products):
    """Generate response for price-related queries"""
    if len(products) == 1:
        p = products[0]
        return f"The {p['name']} costs **Rs. {p['price']:,.0f}**.\n\n{p['description']}"
    
    # Sort by price
    sorted_products = sorted(products, key=lambda x: x['price'])
    cheapest = sorted_products[0]
    most_expensive = sorted_products[-1]
    
    response = f"Here's what I found:\n\n"
    response += f"💰 **Most Affordable**: {cheapest['name']} - Rs. {cheapest['price']:,.0f}\n"
    response += f"💎 **Premium Option**: {most_expensive['name']} - Rs. {most_expensive['price']:,.0f}\n\n"
    response += f"**All options:**\n"
    
    for p in products:
        response += f"• {p['name']}: Rs. {p['price']:,.0f}\n"
    
    return response


def generate_recommendation_response(products, query_lower):
    """Generate response for recommendation queries"""
    # Find the best match (highest similarity)
    best_match = max(products, key=lambda x: x.get('similarity', 0))
    
    response = f"I found some great options for you! 🎯\n\n"
    response += f"**Top Pick**: {best_match['name']}\n"
    response += f"💵 Price: Rs. {best_match['price']:,.0f}\n"
    response += f"📝 {best_match['description']}\n\n"
    
    if len(products) > 1:
        response += f"**Other options you might like:**\n"
        for p in products[1:]:
            response += f"• {p['name']} - Rs. {p['price']:,.0f}\n"
    
    response += f"\nWould you like more details about any of these?"
    
    return response


def generate_comparison_response(products):
    """Generate response for comparison queries"""
    if len(products) < 2:
        p = products[0]
        return f"I found {p['name']}. Would you like me to compare it with another product?"
    
    response = f"Here's a comparison of the products I found:\n\n"
    
    for p in products:
        response += f"**{p['name']}**\n"
        response += f"• Price: Rs. {p['price']:,.0f}\n"
        if p.get('purpose'):
            response += f"• Purpose: {p['purpose']}\n"
        response += f"• {p['description']}\n\n"
    
    return response


def generate_search_response(products):
    """Generate response for general search queries"""
    if len(products) == 1:
        p = products[0]
        return f"I found **{p['name']}**!\n\n💵 **Price**: Rs. {p['price']:,.0f}\n📝 **Description**: {p['description']}\n\nWould you like to know more about this product?"
    
    response = f"I found {len(products)} products matching your search:\n\n"
    
    for i, p in enumerate(products, 1):
        response += f"{i}. **{p['name']}** - Rs. {p['price']:,.0f}\n"
        response += f"   {p['description'][:100]}...\n\n"
    
    response += f"Which one interests you? I can tell you more about any of these!"
    
    return response


def get_fallback_response(user_query):
    """
    Fallback response when no products are found.
    """
    fallbacks = [
        "I couldn't find any products matching your query. Could you try different keywords?",
        "Hmm, I don't see anything like that in our catalog. Would you like to browse our featured products instead?",
        "I'm not sure about that. Can you tell me more about what you're looking for?",
        "Let me help you find what you need! Try asking about specific product names or categories."
    ]
    
    import random
    return random.choice(fallbacks)


def get_chatbot_suggestions():
    """
    Return suggested questions for the chatbot UI.
    """
    return [
        "What's the best gaming phone?",
        "Show me products under Rs. 5000",
        "Compare Iphone 17 and Samsung S27 Ultra",
        "What accessories do you have?",
        "Recommend something for office work"
    ]