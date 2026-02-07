# Backend API

FastAPI server with OpenAI integration for medical translation.

## Install
```bash
pip install -r requirements.txt
```

## Run
```bash
uvicorn main:app --reload
```

## API Endpoints

### `GET /`
Health check

### `GET /languages`
List supported languages

### `POST /translate`
Translate text
```json
{
  "text": "Do you have blurry vision?",
  "source_lang": "en",
  "target_lang": "es",
  "clinical_context": "eye care"
}
```

## Environment Variables
- `OPENAI_API_KEY` (required)
