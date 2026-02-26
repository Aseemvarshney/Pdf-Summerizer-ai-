import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")
genai.configure(api_key=api_key)

print(f"Using API Key: {api_key[:10]}...")

with open("available_models.txt", "w") as f:
    try:
        models = genai.list_models()
        for m in models:
            line = f"{m.name} (methods: {m.supported_generation_methods})\n"
            print(line.strip())
            f.write(line)
    except Exception as e:
        f.write(f"Error listing models: {str(e)}")
        print(f"Error: {e}")
