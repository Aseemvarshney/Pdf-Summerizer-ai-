import os
import google.generativeai as genai
from dotenv import load_dotenv

def test_api():
    load_dotenv(override=True)
    api_key = os.getenv("GEMINI_API_KEY")
    print(f"Testing API Key: {api_key[:5]}...{api_key[-5:] if api_key else 'None'}")
    
    if not api_key:
        print("Error: No API key found in .env")
        return

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-1.5-flash')
    
    try:
        response = model.generate_content("Hello, this is a test.")
        print("Success! Response:")
        print(response.text)
    except Exception as e:
        print("Failed!")
        print(f"Error Type: {type(e).__name__}")
        print(f"Error Message: {str(e)}")

if __name__ == "__main__":
    test_api()
