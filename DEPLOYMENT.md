# 🚀 Deployment Guide

## Option 1: Vercel (Frontend) + Railway (Backend)

### Backend Deployment (Railway)

1. Push to GitHub
2. Go to [Railway.app](https://railway.app)
3. Click "New Project" → "Deploy from GitHub"
4. Select your repo → Select `backend` folder
5. Add environment variable:
   - `OPENAI_API_KEY`: your-key-here
6. Railway auto-detects Python and runs `uvicorn main:app`
7. Copy the public URL (e.g., `https://your-app.up.railway.app`)

### Frontend Deployment (Vercel)

1. Go to [Vercel.com](https://vercel.com)
2. Click "New Project" → Import from GitHub
3. Select your repo
4. Set Root Directory: `frontend`
5. Add environment variable:
   - `REACT_APP_API_URL`: `https://your-railway-url`
6. Deploy

### Update CORS in Backend

After deployment, update `main.py`:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://your-vercel-url.vercel.app"  # Add your Vercel URL
    ],
    # ...
)
```

## Option 2: Single Server (DigitalOcean/AWS)
```bash
# Install dependencies
sudo apt update
sudo apt install python3-pip nginx nodejs npm

# Clone repo
git clone https://github.com/yourusername/clinical-language-bridge
cd clinical-language-bridge

# Setup backend
cd backend
pip3 install -r requirements.txt
# Add .env with OPENAI_API_KEY

# Setup frontend
cd ../frontend
npm install
npm run build

# Configure Nginx (serve frontend, proxy backend)
# Setup systemd service for backend
```

## Option 3: Docker (Coming Soon)

Docker Compose configuration for easy deployment.

## Environment Variables

### Backend
- `OPENAI_API_KEY` (required)
- `PORT` (default: 8000)

### Frontend
- `REACT_APP_API_URL` (default: http://localhost:8000)

## Security Notes
- Never commit `.env` files
- Use HTTPS in production
- Rotate API keys regularly
- Monitor usage and costs
