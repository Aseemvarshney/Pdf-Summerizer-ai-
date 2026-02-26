from flask import Blueprint, request, jsonify, Response, stream_with_context
from backend.services.ai_service import get_summarization, ask_question

summarize_bp = Blueprint('summarize', __name__)

def generate_stream(response):
    """Generator to yield chunks from a Gemini streaming response."""
    try:
        if not response:
             yield "Error: AI response was empty."
             return
        
        if isinstance(response, str):
            yield response
            return

        for chunk in response:
            if hasattr(chunk, 'text'):
                yield chunk.text
    except Exception as e:
        yield f"\n[STREAM ERROR]: {str(e)}"

@summarize_bp.route('/summarize', methods=['POST'])
def summarize():
    data = request.json
    text = data.get('text', '')
    stream = data.get('stream', False)
    
    # Check for custom API key in headers
    custom_key = request.headers.get('X-Gemini-API-Key')
    preferred_model = request.headers.get('X-Preferred-Model')

    if custom_key:
        print(f"[BACKEND] Received custom API key: {custom_key[:5]}...{custom_key[-5:]}")
    else:
        print("[BACKEND] Using server-side API key")
    
    if not text:
        return jsonify({"message": "No text provided"}), 400
        
    result = get_summarization(text, stream=stream, custom_api_key=custom_key, model_name=preferred_model)
    
    if stream:
        return Response(stream_with_context(generate_stream(result)), content_type='text/plain')
    
    return jsonify({"summary": result.text if hasattr(result, 'text') else str(result)}), 200

@summarize_bp.route('/chat', methods=['POST'])
def chat():
    data = request.json
    context = data.get('context', '')
    question = data.get('question', '')
    stream = data.get('stream', True) # Default to True for faster UI
    
    # Check for custom API key in headers
    custom_key = request.headers.get('X-Gemini-API-Key')
    preferred_model = request.headers.get('X-Preferred-Model')

    if custom_key:
        print(f"[BACKEND] Received custom API key for chat: {custom_key[:5]}...{custom_key[-5:]}")
        print(f"[BACKEND] Preferred model from header: {preferred_model}")
    else:
        print("[BACKEND] Using server-side API key for chat")
    
    if not question:
        return jsonify({"message": "No question provided"}), 400
        
    result = ask_question(context, question, stream=stream, custom_api_key=custom_key, model_name=preferred_model)
    
    if stream:
        return Response(stream_with_context(generate_stream(result)), content_type='text/plain')
        
    return jsonify({"answer": result.text if hasattr(result, 'text') else str(result)}), 200
