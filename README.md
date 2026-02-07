# 🏥 Clinical Language Bridge

Real-time medical translation system for eye care clinics.

## Features
- 8 languages supported
- Speech-to-text input
- Text-to-speech output
- Medical vocabulary optimization
- HIPAA-compliant (stateless)
- Fully responsive (phone/tablet/desktop)

## Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- OpenAI API key

### Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\\Scripts\\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
uvicorn main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env if needed (default: http://localhost:8000)
npm start
```

Visit: http://localhost:3000

## Deployment
See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment instructions.

## Tech Stack
- **Backend**: FastAPI, OpenAI API
- **Frontend**: React, Web Speech API
- **Deployment**: Vercel (frontend), Railway/Render (backend)

## License
MIT
