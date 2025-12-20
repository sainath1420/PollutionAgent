"""Simple test script to verify backend endpoints are working."""
import asyncio
import httpx
from models import Location


async def test_endpoints():
    """Test all backend endpoints."""
    base_url = "http://localhost:8000"
    
    # Test location (Hyderabad)
    test_location = {
        "latitude": 17.3850,
        "longitude": 78.4867
    }
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        print("🧪 Testing PollutionAgent Backend Endpoints\n")
        
        # Test 1: Health check
        print("1. Testing /health endpoint...")
        try:
            response = await client.get(f"{base_url}/health")
            print(f"   ✅ Status: {response.status_code}")
            print(f"   Response: {response.json()}\n")
        except Exception as e:
            print(f"   ❌ Error: {e}\n")
        
        # Test 2: Root endpoint
        print("2. Testing / endpoint...")
        try:
            response = await client.get(f"{base_url}/")
            print(f"   ✅ Status: {response.status_code}")
            print(f"   Response: {response.json()}\n")
        except Exception as e:
            print(f"   ❌ Error: {e}\n")
        
        # Test 3: Get pollution data
        print("3. Testing /api/pollution endpoint...")
        try:
            response = await client.get(
                f"{base_url}/api/pollution",
                params={"lat": test_location["latitude"], "lon": test_location["longitude"]}
            )
            print(f"   ✅ Status: {response.status_code}")
            data = response.json()
            print(f"   AQI: {data.get('aqi', 'N/A')}")
            print(f"   PM2.5: {data.get('pm25', 'N/A')} µg/m³")
            print(f"   PM10: {data.get('pm10', 'N/A')} µg/m³\n")
        except Exception as e:
            print(f"   ❌ Error: {e}\n")
        
        # Test 4: Get weather data
        print("4. Testing /api/weather endpoint...")
        try:
            response = await client.get(
                f"{base_url}/api/weather",
                params={"lat": test_location["latitude"], "lon": test_location["longitude"]}
            )
            print(f"   ✅ Status: {response.status_code}")
            data = response.json()
            print(f"   Temperature: {data.get('temperature', 'N/A')}°C")
            print(f"   Wind Speed: {data.get('wind_speed', 'N/A')} m/s\n")
        except Exception as e:
            print(f"   ❌ Error: {e}\n")
        
        # Test 5: Analyze location
        print("5. Testing /api/analyze endpoint...")
        try:
            response = await client.post(
                f"{base_url}/api/analyze",
                json=test_location
            )
            print(f"   ✅ Status: {response.status_code}")
            data = response.json()
            print(f"   Location: {data['location']['latitude']}, {data['location']['longitude']}")
            print(f"   AQI: {data['fused_data']['pollution'].get('aqi', 'N/A')}")
            print(f"   Reasoning: {data['reasoning']['explanation'][:100]}...\n")
        except Exception as e:
            print(f"   ❌ Error: {e}\n")
        
        # Test 6: Analyze routes
        print("6. Testing /api/analyze-routes endpoint...")
        try:
            route_request = {
                "origin": test_location,
                "destination": {
                    "latitude": 17.4486,
                    "longitude": 78.3908
                },
                "travel_mode": "driving",
                "alternatives": True
            }
            response = await client.post(
                f"{base_url}/api/analyze-routes",
                json=route_request
            )
            print(f"   ✅ Status: {response.status_code}")
            data = response.json()
            print(f"   Routes found: {len(data['route_comparison']['routes'])}")
            print(f"   Recommended: {data['route_comparison']['recommended_route_id']}\n")
        except Exception as e:
            print(f"   ❌ Error: {e}\n")
        
        print("✅ Backend testing complete!")


if __name__ == "__main__":
    print("Make sure the backend server is running on http://localhost:8000")
    print("Run: uvicorn main:app --reload\n")
    asyncio.run(test_endpoints())

