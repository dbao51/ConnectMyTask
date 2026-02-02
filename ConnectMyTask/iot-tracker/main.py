from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
import asyncio
import json
import redis
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="ConnectMyTask IoT Tracking Service")

redis_client = redis.Redis(
    host=os.getenv('REDIS_HOST', 'localhost'),
    port=int(os.getenv('REDIS_PORT', 6379)),
    decode_responses=True
)

class LocationUpdate(BaseModel):
    task_id: str
    provider_id: str
    latitude: float
    longitude: float
    accuracy: float
    speed: float = 0.0
    timestamp: datetime

# Store active WebSocket connections
active_connections = {}

@app.websocket("/ws/tracking/{task_id}")
async def websocket_tracking(websocket: WebSocket, task_id: str):
    await websocket.accept()
    active_connections[task_id] = websocket
    
    try:
        while True:
            data = await websocket.receive_json()
            # Process and broadcast location updates
            await broadcast_location_update(task_id, data)
    except WebSocketDisconnect:
        del active_connections[task_id]
    except Exception as e:
        print(f"WebSocket error: {e}")
        del active_connections[task_id]

async def broadcast_location_update(task_id: str, data: dict):
    # Store in Redis for persistence
    redis_key = f"tracking:{task_id}"
    redis_client.setex(redis_key, 300, json.dumps(data))  # Store for 5 minutes
    
    # Broadcast to all connected clients for this task
    if task_id in active_connections:
        try:
            await active_connections[task_id].send_json(data)
        except:
            pass

@app.post("/api/tracking/update")
async def update_location(update: LocationUpdate):
    try:
        # Validate location
        if not (-90 <= update.latitude <= 90) or not (-180 <= update.longitude <= 180):
            return {"success": False, "error": "Invalid coordinates"}
        
        # Check if provider is at task location (for verification)
        task_location = redis_client.get(f"task:location:{update.task_id}")
        
        verification_result = {
            "isValid": True,
            "distanceFromTask": 0.0,
            "isAtLocation": False,
            "timestamp": update.timestamp.isoformat()
        }
        
        if task_location:
            task_loc = json.loads(task_location)
            distance = calculate_distance(
                update.latitude, update.longitude,
                task_loc['latitude'], task_loc['longitude']
            )
            verification_result['distanceFromTask'] = round(distance, 2)
            verification_result['isAtLocation'] = distance < 0.1  # Within 100 meters
        
        # Store update
        update_data = {
            **update.dict(),
            "verification": verification_result
        }
        
        # Broadcast via WebSocket
        await broadcast_location_update(update.task_id, update_data)
        
        return {
            "success": True,
            "verification": verification_result,
            "message": "Location updated successfully"
        }
        
    except Exception as e:
        return {"success": False, "error": str(e)}

def calculate_distance(lat1, lon1, lat2, lon2):
    # Haversine formula
    from math import radians, sin, cos, sqrt, atan2
    R = 6371.0  # Earth radius in km
    
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    
    return R * c

@app.get("/api/tracking/task/{task_id}")
async def get_tracking_history(task_id: str):
    try:
        # Get recent tracking data from Redis
        redis_key = f"tracking:history:{task_id}"
        history = redis_client.lrange(redis_key, 0, 50)  # Last 50 updates
        
        return {
            "success": True,
            "taskId": task_id,
            "history": [json.loads(point) for point in history],
            "currentLocation": json.loads(redis_client.get(f"tracking:{task_id}") or "{}")
        }
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)