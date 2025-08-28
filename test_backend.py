#!/usr/bin/env python3
"""
Test script for YouTube AI Analyzer Backend
"""

import requests
import json
import time

# Backend configuration
BACKEND_URL = "http://localhost:8000"

def test_health():
    """Test the health endpoint"""
    print("🏥 Testing health endpoint...")
    try:
        response = requests.get(f"{BACKEND_URL}/health")
        if response.status_code == 200:
            print("✅ Health check passed")
            print(f"   Response: {response.json()}")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to backend server")
        print("   Make sure the server is running on http://localhost:8000")
        return False
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return False

def test_process_video():
    """Test video processing endpoint"""
    print("\n🎥 Testing video processing...")
    
    # Sample transcript data
    sample_data = {
        "video_id": "test_video_123",
        "transcript": """
        This is a sample transcript for testing purposes. 
        It contains some sample content that we can use to test 
        the AI analysis capabilities of our YouTube transcript analyzer.
        The transcript includes various topics and information that 
        can be processed and analyzed by our LangChain and Ollama integration.
        """,
        "title": "Test Video",
        "channel": "Test Channel"
    }
    
    try:
        response = requests.post(
            f"{BACKEND_URL}/process-video",
            json=sample_data,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Video processing successful")
            print(f"   Video ID: {result['video_id']}")
            print(f"   Chunks: {result['chunks_count']}")
            print(f"   Vector Store: {result['vector_store_created']}")
            return True
        else:
            print(f"❌ Video processing failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Video processing error: {e}")
        return False

def test_ask_question():
    """Test question asking endpoint"""
    print("\n❓ Testing question asking...")
    
    question_data = {
        "video_id": "test_video_123",
        "question": "What is the main topic of this video?",
        "transcript": """
        This is a sample transcript for testing purposes. 
        It contains some sample content that we can use to test 
        the AI analysis capabilities of our YouTube transcript analyzer.
        The transcript includes various topics and information that 
        can be processed and analyzed by our LangChain and Ollama integration.
        """
    }
    
    try:
        response = requests.post(
            f"{BACKEND_URL}/ask-question",
            json=question_data,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Question asking successful")
            print(f"   Video ID: {result['video_id']}")
            print(f"   Answer: {result['answer'][:100]}...")
            return True
        else:
            print(f"❌ Question asking failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Question asking error: {e}")
        return False

def test_video_info():
    """Test video info endpoint"""
    print("\n📺 Testing video info...")
    
    try:
        response = requests.get(f"{BACKEND_URL}/video/test_video_123")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Video info retrieval successful")
            print(f"   Video ID: {result['video_id']}")
            print(f"   Chunks: {result['chunks_count']}")
            print(f"   Transcript Length: {result['transcript_length']}")
            return True
        else:
            print(f"❌ Video info retrieval failed: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Video info retrieval error: {e}")
        return False

def test_clear_video():
    """Test video clearing endpoint"""
    print("\n🗑️ Testing video clearing...")
    
    try:
        response = requests.delete(f"{BACKEND_URL}/video/test_video_123")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Video clearing successful")
            print(f"   Message: {result['message']}")
            return True
        else:
            print(f"❌ Video clearing failed: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Video clearing error: {e}")
        return False

def main():
    """Run all tests"""
    print("🧪 YouTube AI Analyzer Backend Test Suite")
    print("=" * 50)
    
    # Check if backend is running
    if not test_health():
        print("\n❌ Backend server is not running or not accessible")
        print("   Please start the backend server first:")
        print("   cd backend && python app.py")
        return
    
    # Run tests
    tests = [
        test_process_video,
        test_ask_question,
        test_video_info,
        test_clear_video
    ]
    
    passed = 0
    total = len(tests)
    
    for test in tests:
        if test():
            passed += 1
        time.sleep(1)  # Small delay between tests
    
    # Summary
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! Backend is working correctly.")
    else:
        print("⚠️  Some tests failed. Check the output above for details.")
    
    print("\n🚀 Your Chrome extension should now work with this backend!")

if __name__ == "__main__":
    main()