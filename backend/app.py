from flask import Flask
from flask_cors import CORS
import os
from dotenv import load_dotenv
from backend.database import db
from backend.routes.auth import auth_bp
from backend.routes.upload import upload_bp
from backend.routes.summarize import summarize_bp

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*", "allow_headers": ["Content-Type", "X-Gemini-API-Key", "X-Preferred-Model"]}})

# Configuration
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///ai_analyzer.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

# Ensure upload folder exists
if not os.path.exists(app.config['UPLOAD_FOLDER']):
    os.makedirs(app.config['UPLOAD_FOLDER'])

# Register Blueprints
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(upload_bp, url_prefix='/api')
app.register_blueprint(summarize_bp, url_prefix='/api')

with app.app_context():
    db.create_all()

@app.route('/')
def home():
    return {"message": "AI Document Analyzer API is running"}

if __name__ == '__main__':
    app.run(debug=True, port=5000)

