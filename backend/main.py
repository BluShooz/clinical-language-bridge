from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, validator
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

# Initialize OpenAI client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

app = FastAPI(title="Clinical Language Bridge", version="1.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        # Add your production URLs here:
        # "https://your-app.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Supported Languages
SUPPORTED_LANGUAGES = {
    "en": "English",
    "es": "Spanish",
    "mh": "Marshallese",
    "de": "German",
    "fr": "French",
    "ar": "Arabic",
    "zh": "Chinese (Mandarin)",
    "vi": "Vietnamese"
}

# Medical Vocabulary Layer - Eye Care Specific
MEDICAL_GLOSSARY = {
    "blurry vision": "vision that lacks clarity or sharpness",
    "eye pressure": "intraocular pressure, the fluid pressure inside the eye",
    "glaucoma": "eye disease that damages the optic nerve, often from high pressure",
    "cataracts": "clouding of the eye's natural lens",
    "dilation": "widening of the pupil using eye drops for examination",
    "contact lens discomfort": "irritation or pain from wearing contact lenses",
    "floaters": "small spots or threads in your vision",
    "retina": "light-sensitive tissue at the back of the eye",
    "optic nerve": "nerve that transmits visual information to the brain",
    "presbyopia": "age-related difficulty focusing on close objects",
    "astigmatism": "irregular curvature of the cornea causing blurred vision",
    "macular degeneration": "deterioration of the central part of the retina",
    "dry eye": "insufficient tear production or poor tear quality",
    "conjunctivitis": "pink eye, inflammation of the eye's outer membrane",
    "cornea": "clear front surface of the eye",
    "pupils": "opening in the center of the iris that controls light entry",
    "vision screening": "basic eye test to check visual acuity",
    "refraction test": "test to determine prescription for glasses or contacts",
    "tonometry": "test to measure eye pressure"
}

# Request Model with Validation
class TranslateRequest(BaseModel):
    text: str
    source_lang: str
    target_lang: str
    clinical_context: str = "eye care"
    
    @validator('text')
    def text_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('Text cannot be empty')
        if len(v) > 1000:
            raise ValueError('Text too long (max 1000 characters)')
        return v.strip()
    
    @validator('source_lang', 'target_lang')
    def valid_language(cls, v):
        if v not in SUPPORTED_LANGUAGES:
            raise ValueError(f'Language {v} not supported')
        return v


def inject_medical_context(text: str, context: str) -> str:
    """
    Inject medical vocabulary definitions for better translation accuracy
    """
    context_additions = []
    
    text_lower = text.lower()
    for term, definition in MEDICAL_GLOSSARY.items():
        if term in text_lower:
            context_additions.append(f"'{term}' = {definition}")
    
    if context_additions:
        glossary_context = "\n".join(context_additions)
        return f"Medical terms in this text:\n{glossary_context}\n\nBe precise with these medical terms."
    
    return ""


@app.get("/")
def read_root():
    return {
        "service": "Clinical Language Bridge",
        "version": "1.0.0",
        "status": "operational",
        "supported_languages": SUPPORTED_LANGUAGES
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/languages")
def get_languages():
    return {"languages": SUPPORTED_LANGUAGES}


@app.post("/translate")
def translate(req: TranslateRequest):
    try:
        # Inject medical vocabulary context
        medical_context = inject_medical_context(req.text, req.clinical_context)
        
        # Build system prompt
        system_prompt = f"""You are a professional medical translator specializing in {req.clinical_context}.

Your task:
- Translate from {SUPPORTED_LANGUAGES[req.source_lang]} to {SUPPORTED_LANGUAGES[req.target_lang]}
- Maintain medical accuracy above all
- Use clear, calm, professional language
- Avoid slang or colloquialisms
- Preserve the exact medical meaning
- Keep the tone reassuring for patients

{medical_context}"""

        # Call OpenAI API
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": req.text}
            ],
            temperature=0.3,  # Lower temperature for consistent medical translation
            max_tokens=500
        )
        
        translated_text = response.choices[0].message.content.strip()
        
        return {
            "success": True,
            "translated_text": translated_text,
            "source_language": SUPPORTED_LANGUAGES[req.source_lang],
            "target_language": SUPPORTED_LANGUAGES[req.target_lang],
            "medical_terms_detected": len([t for t in MEDICAL_GLOSSARY if t in req.text.lower()])
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Translation error: {str(e)}")


@app.post("/validate-text")
def validate_text(text: str):
    """Quick endpoint to check if text contains medical terms"""
    detected_terms = [term for term in MEDICAL_GLOSSARY if term in text.lower()]
    return {
        "has_medical_terms": len(detected_terms) > 0,
        "detected_terms": detected_terms
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
