"""
Gemini AI Client — Shared helper for accessing Google Gemini 1.5 Flash/Pro.
Used across crisis_nlp.py, ocr_clustering.py, and matching_engine.py.
"""
import os
from typing import Optional

_gemini_model = None

def get_gemini_model(model_name: str = "gemini-1.5-flash"):
    """
    Initialize and return the Gemini model. Caches the instance.
    Requires GEMINI_API_KEY environment variable.
    """
    global _gemini_model
    if _gemini_model is not None:
        return _gemini_model
    try:
        import google.generativeai as genai
        api_key = os.environ.get("GEMINI_API_KEY", "")
        if not api_key:
            return None
        genai.configure(api_key=api_key)
        _gemini_model = genai.GenerativeModel(model_name)
        return _gemini_model
    except ImportError:
        return None
    except Exception:
        return None


def gemini_generate(prompt: str, model_name: str = "gemini-1.5-flash") -> Optional[str]:
    """
    Send a text prompt to Gemini and return the text response.
    Returns None if Gemini is unavailable or any error occurs.
    """
    model = get_gemini_model(model_name)
    if model is None:
        return None
    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception:
        return None


def is_gemini_available() -> bool:
    """Check if Gemini API is configured and accessible."""
    return get_gemini_model() is not None
