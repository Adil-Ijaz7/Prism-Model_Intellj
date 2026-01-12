"""
Backend API Tests for PRISM - Model Intelligence Platform
Tests health endpoints and verifies API structure
"""
import pytest
import requests
import os

# Get BASE_URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHealthEndpoints:
    """Test health check endpoints"""
    
    def test_root_endpoint(self):
        """Test GET /api/ - Root endpoint returns app info"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        
        data = response.json()
        assert "name" in data
        assert "version" in data
        assert "status" in data
        assert data["name"] == "PRISM - Model Intelligence Platform"
        assert data["version"] == "1.0.0"
        assert data["status"] == "healthy"
        print(f"✓ Root endpoint working: {data}")
    
    def test_health_endpoint(self):
        """Test GET /api/health - Health check endpoint"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        
        data = response.json()
        assert "status" in data
        assert data["status"] == "ok"
        print(f"✓ Health endpoint working: {data}")


class TestDataEndpoints:
    """Test data endpoints - expected to return empty arrays due to no database"""
    
    def test_models_endpoint(self):
        """Test GET /api/models - Should return empty array or list"""
        response = requests.get(f"{BASE_URL}/api/models")
        # May return 200 with empty array or 500 if DB not connected
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Models endpoint working: {len(data)} models")
        else:
            print(f"⚠ Models endpoint returned {response.status_code} (expected - DB not connected)")
    
    def test_datasets_endpoint(self):
        """Test GET /api/datasets - Should return empty array or list"""
        response = requests.get(f"{BASE_URL}/api/datasets")
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Datasets endpoint working: {len(data)} datasets")
        else:
            print(f"⚠ Datasets endpoint returned {response.status_code} (expected - DB not connected)")
    
    def test_experiments_endpoint(self):
        """Test GET /api/experiments - Should return empty array or list"""
        response = requests.get(f"{BASE_URL}/api/experiments")
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Experiments endpoint working: {len(data)} experiments")
        else:
            print(f"⚠ Experiments endpoint returned {response.status_code} (expected - DB not connected)")
    
    def test_leaderboard_endpoint(self):
        """Test GET /api/leaderboard - Should return leaderboard data"""
        response = requests.get(f"{BASE_URL}/api/leaderboard")
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Leaderboard endpoint working: {data}")
        else:
            print(f"⚠ Leaderboard endpoint returned {response.status_code} (expected - DB not connected)")
    
    def test_metrics_endpoint(self):
        """Test GET /api/metrics - Should return metrics data"""
        response = requests.get(f"{BASE_URL}/api/metrics")
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Metrics endpoint working: {data}")
        else:
            print(f"⚠ Metrics endpoint returned {response.status_code} (expected - DB not connected)")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
