import os
import time
import google.generativeai as genai
from google.api_core import exceptions
from PIL import Image
from dotenv import load_dotenv

load_dotenv(override=True)

# Optimized model list: prioritizing faster models and those with better quotas
MODELS_TO_TRY = [
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
    'gemini-1.5-flash-latest',
    'gemini-2.0-flash',
]

def generate_content_with_retry(prompt_parts, retries=2, stream=False, custom_api_key=None, model_name=None):
    """Generates content trying multiple models and using retries for 429 errors."""
    last_exception = None
    
    # If a specific model is requested by the user, prioritize it, but fall back to others
    if model_name:
        models_to_use = [model_name] + [m for m in MODELS_TO_TRY if m != model_name]
    else:
        models_to_use = MODELS_TO_TRY
    
    for m_name in models_to_use:
        model = genai.GenerativeModel(m_name)
        for i in range(retries):
            try:
                response = model.generate_content(prompt_parts, stream=stream)
                if stream:
                    return response
                return response
            except exceptions.ResourceExhausted as e:
                last_exception = e
                err_msg = str(e)
                
                if "RequestsPerDay" in err_msg:
                    print(f"Daily limit hit for {m_name}. Trying next model...")
                    break 
                
                if i < retries - 1:
                    wait_time = 1 if i == 0 else (2 ** i) + 1
                    print(f"Rate limit hit for {m_name}. Retrying in {wait_time}s...")
                    time.sleep(wait_time)
                else:
                    print(f"Retries exhausted for {m_name}. Trying next model...")
            except Exception as e:
                last_exception = e
                print(f"Error calling {m_name}: {str(e)}")
                break
                
    if last_exception:
        err_str = str(last_exception)
        if "RequestsPerDay" in err_str or "quota" in err_str.lower():
            return "ERROR: You have reached your TOTAL DAILY QUOTA for Gemini. Please visit [Google AI Studio](https://aistudio.google.com/app/apikey) to get your own FREE API key and enter it in Settings to continue."
        raise last_exception

def analyze_image(image_path):
    load_dotenv(override=True)
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return "Gemini API key not found."

    genai.configure(api_key=api_key)
    
    try:
        img = Image.open(image_path)
        prompt = "OCR and summarize this image briefly. List key points."
        response = generate_content_with_retry([prompt, img])
        return response.text
    except Exception as e:
        return f"Error from Gemini AI service (Image): {str(e)}"

def get_summarization(text, stream=False, custom_api_key=None, model_name=None):
    load_dotenv(override=True)
    api_key = custom_api_key or os.getenv("GEMINI_API_KEY")
    if not api_key:
        return "Gemini API key not found. Please add GEMINI_API_KEY to your .env file or Settings."

    print(f"[AI SERVICE] Configuring GenAI for summarization with key: {api_key[:5]}...{api_key[-5:] if api_key else 'None'}")
    genai.configure(api_key=api_key)
    
    try:
        prompt = f"Summarize concisely:\n\n{text}"
        return generate_content_with_retry(prompt, stream=stream, custom_api_key=custom_api_key, model_name=model_name)
    except Exception as e:
        return f"Error from Gemini AI service: {str(e)}"

def ask_question(context, question, stream=False, custom_api_key=None, model_name=None):
    load_dotenv(override=True)
    api_key = custom_api_key or os.getenv("GEMINI_API_KEY")
    if not api_key:
        return "Gemini API key not found."

    genai.configure(api_key=api_key)

    try:
        if not context or context.strip() == "":
            prompt = f"Question: {question}\nAnswer clearly and concisely."
        else:
            prompt = f"Context: {context}\nQuestion: {question}\nAnswer using the context provided."

        return generate_content_with_retry(prompt, stream=stream, custom_api_key=custom_api_key, model_name=model_name)
    except Exception as e:
        return f"Error from Gemini AI service: {str(e)}"
