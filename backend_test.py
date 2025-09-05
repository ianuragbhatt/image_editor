#!/usr/bin/env python3
"""
Backend API Testing for Image Editing Mobile App
Tests the FastAPI backend endpoints for functionality and reliability.
"""

import requests
import base64
import json
import os
from io import BytesIO
from PIL import Image
import time

# Configuration
BACKEND_URL = "https://editlense.preview.emergentagent.com/api"

def create_test_image_base64():
    """Create a simple test image and return as base64 string"""
    # Create a simple 100x100 red square image
    img = Image.new('RGB', (100, 100), color='red')
    buffer = BytesIO()
    img.save(buffer, format='PNG')
    img_data = buffer.getvalue()
    return base64.b64encode(img_data).decode('utf-8')

def test_api_health_check():
    """Test the root endpoint /api/ for basic health check"""
    print("🔍 Testing API Health Check...")
    
    try:
        response = requests.get(f"{BACKEND_URL}/", timeout=10)
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if data.get("message") == "Hello World":
                print("✅ API Health Check: PASSED")
                return True
            else:
                print("❌ API Health Check: FAILED - Unexpected response message")
                return False
        else:
            print(f"❌ API Health Check: FAILED - Status code {response.status_code}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ API Health Check: FAILED - Connection error: {e}")
        return False
    except Exception as e:
        print(f"❌ API Health Check: FAILED - Unexpected error: {e}")
        return False

def test_image_editing_endpoint():
    """Test the /api/edit-image endpoint with a sample image"""
    print("\n🎨 Testing Image Editing Endpoint...")
    
    try:
        # Create test image
        test_image_b64 = create_test_image_base64()
        
        # Prepare request payload
        payload = {
            "image_base64": test_image_b64,
            "instruction": "Make this image blue instead of red"
        }
        
        print("Sending image editing request...")
        print(f"Image size: {len(test_image_b64)} characters")
        print(f"Instruction: {payload['instruction']}")
        
        # Send request with longer timeout for AI processing
        response = requests.post(
            f"{BACKEND_URL}/edit-image", 
            json=payload,
            timeout=60,  # Longer timeout for AI processing
            headers={"Content-Type": "application/json"}
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Success: {data.get('success')}")
            print(f"Message: {data.get('message')}")
            
            if data.get('success'):
                edited_image = data.get('edited_image_base64')
                if edited_image and len(edited_image) > 0:
                    print(f"✅ Image Editing: PASSED - Received edited image ({len(edited_image)} characters)")
                    return True
                else:
                    print("❌ Image Editing: FAILED - No edited image returned")
                    return False
            else:
                print(f"❌ Image Editing: FAILED - API returned success=false: {data.get('message')}")
                return False
        else:
            print(f"❌ Image Editing: FAILED - Status code {response.status_code}")
            try:
                error_data = response.json()
                print(f"Error details: {error_data}")
            except:
                print(f"Error response: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print("❌ Image Editing: FAILED - Request timeout (AI processing took too long)")
        return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Image Editing: FAILED - Connection error: {e}")
        return False
    except Exception as e:
        print(f"❌ Image Editing: FAILED - Unexpected error: {e}")
        return False

def test_image_editing_with_invalid_data():
    """Test the image editing endpoint with invalid data to check error handling"""
    print("\n🚫 Testing Image Editing with Invalid Data...")
    
    try:
        # Test with invalid base64
        payload = {
            "image_base64": "invalid_base64_data",
            "instruction": "Make this blue"
        }
        
        response = requests.post(
            f"{BACKEND_URL}/edit-image", 
            json=payload,
            timeout=30,
            headers={"Content-Type": "application/json"}
        )
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code in [400, 422, 500]:
            print("✅ Error Handling: PASSED - API properly handles invalid data")
            return True
        else:
            print(f"❌ Error Handling: FAILED - Expected error status, got {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Error Handling: FAILED - Unexpected error: {e}")
        return False

def run_all_tests():
    """Run all backend tests and provide summary"""
    print("=" * 60)
    print("🚀 BACKEND API TESTING - IMAGE EDITING MOBILE APP")
    print("=" * 60)
    
    results = []
    
    # Test 1: API Health Check
    results.append(("API Health Check", test_api_health_check()))
    
    # Test 2: Image Editing Functionality
    results.append(("Image Editing", test_image_editing_endpoint()))
    
    # Test 3: Error Handling
    results.append(("Error Handling", test_image_editing_with_invalid_data()))
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    
    passed = 0
    total = len(results)
    
    for test_name, result in results:
        status = "✅ PASSED" if result else "❌ FAILED"
        print(f"{test_name}: {status}")
        if result:
            passed += 1
    
    print(f"\nOverall: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! Backend API is working correctly.")
        return True
    else:
        print("⚠️  Some tests failed. Please check the issues above.")
        return False

if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)