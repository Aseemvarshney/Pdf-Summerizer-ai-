from flask import Blueprint, request, jsonify
import os
from werkzeug.utils import secure_filename
from backend.services.pdf_reader import extract_text_from_pdf
from backend.services.ai_service import analyze_image

upload_bp = Blueprint('upload', __name__)

ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@upload_bp.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({"message": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"message": "No selected file"}), 400
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Use current working directory to find uploads folder relative to app.py
        upload_path = os.path.join('uploads', filename)
        file.save(upload_path)
        
        text = ""
        if filename.endswith('.pdf'):
            text = extract_text_from_pdf(upload_path)
        else:
            # Handle image analysis using Gemini
            text = analyze_image(upload_path)
            
        return jsonify({
            "message": "File uploaded successfully",
            "filename": filename,
            "text_preview": text[:500]
        }), 200
    return jsonify({"message": "File type not allowed"}), 400
