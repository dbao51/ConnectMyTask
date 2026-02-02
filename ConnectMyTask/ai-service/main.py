from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
import joblib
import redis
import json
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="ConnectMyTask AI Service")

# Connect to Redis for caching
redis_client = redis.Redis(
    host=os.getenv('REDIS_HOST', 'localhost'),
    port=int(os.getenv('REDIS_PORT', 6379)),
    decode_responses=True
)

# Models
class TaskData(BaseModel):
    category: str
    location: str
    budget: float
    complexity: str = "MEDIUM"
    urgency: str = "NORMAL"
    client_rating: float = 4.0

class ProviderMatchRequest(BaseModel):
    task_id: str
    provider_ids: list[str]
    task_category: str
    location: dict
    budget: float

# Price prediction model
class PricePredictor:
    def __init__(self):
        self.model = self.load_model()
        self.category_weights = {
            'DELIVERY': 1.0,
            'HOME_REPAIR': 1.5,
            'CLEANING': 1.2,
            'IT_SUPPORT': 1.8,
            'OTHER': 1.0
        }
        
    def load_model(self):
        try:
            return joblib.load('models/price_model.pkl')
        except:
            # Return a simple model for demo
            return RandomForestRegressor(n_estimators=100, random_state=42)
    
    def predict_price(self, task_data: TaskData):
        cache_key = f"price:{task_data.category}:{task_data.location}:{task_data.budget}"
        cached_price = redis_client.get(cache_key)
        
        if cached_price:
            return float(cached_price)
        
        # Feature engineering
        base_price = task_data.budget if task_data.budget > 0 else 50.0
        category_weight = self.category_weights.get(task_data.category, 1.0)
        
        # Simulate AI calculation
        complexity_multiplier = {
            "LOW": 0.8,
            "MEDIUM": 1.0,
            "HIGH": 1.5
        }.get(task_data.complexity, 1.0)
        
        urgency_multiplier = {
            "LOW": 0.9,
            "NORMAL": 1.0,
            "HIGH": 1.3,
            "URGENT": 1.8
        }.get(task_data.urgency, 1.0)
        
        client_rating_factor = max(0.8, min(1.2, task_data.client_rating / 5.0))
        
        # Calculate AI suggested price
        ai_price = base_price * category_weight * complexity_multiplier * urgency_multiplier * client_rating_factor
        ai_price = max(10, min(ai_price, 1000))  # Clamp between $10-$1000
        
        # Cache result
        redis_client.setex(cache_key, 3600, str(ai_price))  # Cache for 1 hour
        
        return round(ai_price, 2)

price_predictor = PricePredictor()

@app.post("/api/ai/predict-price")
async def predict_price(data: TaskData):
    try:
        price = price_predictor.predict_price(data)
        return {
            "success": True,
            "aiSuggestedPrice": price,
            "currency": "USD",
            "confidence": 0.85
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/match-providers")
async def match_providers(request: ProviderMatchRequest):
    try:
        # Simulate AI matching algorithm
        matches = []
        
        for i, provider_id in enumerate(request.provider_ids):
            # Calculate match score based on various factors
            distance_score = np.random.uniform(0.7, 1.0)
            rating_score = np.random.uniform(0.6, 1.0)
            category_match = np.random.uniform(0.8, 1.0)
            
            total_score = (distance_score * 0.4 + rating_score * 0.4 + category_match * 0.2) * 100
            
            matches.append({
                "providerId": provider_id,
                "matchScore": round(total_score, 2),
                "estimatedPrice": round(request.budget * np.random.uniform(0.8, 1.2), 2),
                "distanceKm": round(np.random.uniform(0.5, 10.0), 1)
            })
        
        # Sort by match score
        matches.sort(key=lambda x: x["matchScore"], reverse=True)
        
        return {
            "success": True,
            "taskId": request.task_id,
            "matches": matches[:5],  # Top 5 matches
            "algorithm": "hybrid_recommendation_v1"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/analyze-sentiment")
async def analyze_sentiment(text: str):
    # Simple sentiment analysis
    positive_words = ["good", "great", "excellent", "professional", "recommend"]
    negative_words = ["bad", "poor", "late", "unprofessional", "avoid"]
    
    text_lower = text.lower()
    positive_count = sum(1 for word in positive_words if word in text_lower)
    negative_count = sum(1 for word in negative_words if word in text_lower)
    
    if positive_count > negative_count:
        sentiment = "POSITIVE"
        score = min(1.0, positive_count / 10)
    elif negative_count > positive_count:
        sentiment = "NEGATIVE"
        score = min(1.0, negative_count / 10)
    else:
        sentiment = "NEUTRAL"
        score = 0.5
    
    return {
        "sentiment": sentiment,
        "score": round(score, 2),
        "positiveCount": positive_count,
        "negativeCount": negative_count
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)