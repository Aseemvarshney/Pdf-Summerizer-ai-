import os
import google.generativeai as genai
from dotenv import load_dotenv

def test_gen():
    load_dotenv(override=True)
    api_key = os.getenv("GEMINI_API_KEY")
    print(f"Testing generation with API Key: {api_key[:5]}...{api_key[-5:] if api_key else 'None'}")
    
    if not api_key:
        print("Error: No API key found in .env")
        return

    genai.configure(api_key=api_key)
    # Using a model that was listed in list_models.py
    model = genai.GenerativeModel('gemini-2.0-flash-lite')
    
    try:
        print("Sending test prompt...")
        response = model.generate_content("Hello")
        print("Response successful:")
        print(response.text)
    except Exception as e:
        print("Generation failed!")
        print(f"Error Message: {str(e)}")

if __name__ == "__main__":
    test_gen()
