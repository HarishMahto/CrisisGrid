"""
Crisis NLP Detection — powered by Google Gemini 1.5 Flash.
Falls back to keyword-based detection when Gemini is unavailable.

Primary (Gemini): Sends article text to Gemini with a structured JSON prompt.
Gemini returns: crisis_type, severity, confidence, affected_region, summary.

Fallback (keyword): Matches against CRISIS_KEYWORDS and SEVERITY_KEYWORDS dicts.
"""
import re
import json
from typing import Dict, List, Optional

# ─── Keyword fallback data ──────────────────────────────────────────────────
CRISIS_KEYWORDS = {
    "flood": {
        "keywords": ["flood", "flooding", "inundation", "flash flood", "deluge", "submerged", "waterlogged"],
        "severity_high": ["severe flood", "major flood", "catastrophic", "deadly flood"]
    },
    "earthquake": {
        "keywords": ["earthquake", "quake", "tremor", "seismic", "magnitude", "aftershock", "richter"],
        "severity_high": ["major earthquake", "devastating", "collapsed buildings", "casualties"]
    },
    "fire": {
        "keywords": ["wildfire", "forest fire", "blaze", "inferno", "fire outbreak", "bushfire"],
        "severity_high": ["uncontrolled fire", "spreading fire", "evacuate"]
    },
    "shortage": {
        "keywords": ["food shortage", "water shortage", "supply shortage", "scarcity", "famine", "drought"],
        "severity_high": ["severe shortage", "acute shortage", "starvation", "famine"]
    },
    "health": {
        "keywords": ["epidemic", "outbreak", "pandemic", "disease spread", "health crisis", "contamination"],
        "severity_high": ["rapidly spreading", "fatalities", "emergency health"]
    },
}

SEVERITY_KEYWORDS = {
    "critical": ["catastrophic", "deadly", "mass casualties", "declared emergency", "disaster zone"],
    "high":     ["severe", "major", "devastating", "thousands affected", "evacuate"],
    "medium":   ["moderate", "significant", "hundreds affected", "warning"],
    "low":      ["minor", "contained", "small"],
}

VALID_TYPES     = {"flood", "earthquake", "fire", "shortage", "health", "other"}
VALID_SEVERITIES = {"critical", "high", "medium", "low"}


# ─── Keyword fallback functions ──────────────────────────────────────────────

def _kw_detect_crisis_type(text: str) -> tuple:
    """Returns (crisis_type, confidence) using keyword matching."""
    text_lower = text.lower()
    best_type, best_score = "other", 0
    for crisis_type, data in CRISIS_KEYWORDS.items():
        matches = sum(1 for kw in data["keywords"] if kw in text_lower)
        if matches > best_score:
            best_score = matches
            best_type = crisis_type
    confidence = min(1.0, best_score * 0.25)
    return best_type, confidence


def _kw_detect_severity(text: str) -> str:
    text_lower = text.lower()
    for severity, kws in SEVERITY_KEYWORDS.items():
        if any(kw in text_lower for kw in kws):
            return severity
    return "low"


def _keyword_analyze(text: str) -> Dict:
    """Full keyword-based analysis (fallback)."""
    crisis_type, confidence = _kw_detect_crisis_type(text)
    severity = _kw_detect_severity(text)
    keywords_found = [kw for data in CRISIS_KEYWORDS.values()
                      for kw in data["keywords"] if kw in text.lower()]
    return {
        "crisis_type": crisis_type,
        "severity": severity,
        "confidence": confidence,
        "keywords_found": keywords_found,
        "affected_region": None,
        "summary": text[:200],
        "source": "keyword_fallback",
    }


# ─── Gemini-powered analysis ─────────────────────────────────────────────────

_GEMINI_PROMPT_TEMPLATE = """You are a disaster response AI analyst. Analyze the following news text and return a JSON object only — no explanation, no markdown.

Text: "{text}"

Return this exact JSON structure:
{{
  "crisis_type": "<one of: flood, earthquake, fire, shortage, health, other>",
  "severity": "<one of: critical, high, medium, low>",
  "confidence": <float 0.0-1.0>,
  "affected_region": "<city/region or null>",
  "summary": "<one sentence summary of the crisis>",
  "keywords_found": ["<relevant keyword>", ...]
}}

Rules:
- confidence should reflect how clearly this is a real crisis (0 = not a crisis, 1 = definite major crisis)
- If the text is not about a disaster, set confidence < 0.3 and crisis_type to "other"
- affected_region should be the specific location mentioned, or null if vague
"""

def _gemini_analyze(text: str) -> Optional[Dict]:
    """Use Gemini to analyze crisis text. Returns None if unavailable."""
    try:
        import sys, os
        sys.path.insert(0, os.path.dirname(__file__))
        from gemini_client import gemini_generate
        prompt = _GEMINI_PROMPT_TEMPLATE.format(text=text[:2000])
        raw = gemini_generate(prompt)
        if not raw:
            return None
        # Extract JSON from response
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        if not json_match:
            return None
        result = json.loads(json_match.group())
        # Validate and sanitize
        result["crisis_type"] = result.get("crisis_type", "other")
        if result["crisis_type"] not in VALID_TYPES:
            result["crisis_type"] = "other"
        result["severity"] = result.get("severity", "medium")
        if result["severity"] not in VALID_SEVERITIES:
            result["severity"] = "medium"
        result["confidence"] = max(0.0, min(1.0, float(result.get("confidence", 0.5))))
        result["source"] = "gemini-1.5-flash"
        return result
    except Exception:
        return None


# ─── Public API ──────────────────────────────────────────────────────────────

def analyze_text(text: str) -> Dict:
    """
    Analyze text for crisis signals.
    Uses Gemini 1.5 Flash when available, falls back to keyword matching.
    """
    result = _gemini_analyze(text)
    if result is not None:
        return result
    return _keyword_analyze(text)


def detect_crises_from_news(api_key: Optional[str] = None) -> List[Dict]:
    """
    Fetch news articles and detect crisis events using Gemini NLP.
    Falls back to keyword detection. Returns demo data if no News API key.
    """
    results = []

    # Demo data used when no News API key is configured
    _demo_articles = [
        {
            "title": "Severe flooding hits coastal regions of Bangladesh",
            "description": "Massive floods have inundated thousands of homes, displacing over 200,000 people. Relief workers are struggling to reach isolated villages.",
            "url": "", "latitude": 23.6850, "longitude": 90.3563,
        },
        {
            "title": "Earthquake of magnitude 6.8 recorded near Delhi",
            "description": "A major earthquake early this morning caused building collapses and triggered casualties in several districts near the capital.",
            "url": "", "latitude": 28.6139, "longitude": 77.2090,
        },
        {
            "title": "Severe food shortage crisis in drought-affected districts",
            "description": "Prolonged drought has led to acute food shortage. Thousands of families face starvation with emergency aid yet to arrive.",
            "url": "", "latitude": 20.5937, "longitude": 78.9629,
        },
    ]

    if not api_key:
        for article in _demo_articles:
            analysis = analyze_text(f"{article['title']} {article['description']}")
            results.append({**article, **analysis})
        return results

    try:
        import requests
        url = (
            f"https://newsapi.org/v2/everything"
            f"?q=disaster+flood+earthquake+crisis+emergency"
            f"&apiKey={api_key}&pageSize=20&language=en&sortBy=publishedAt"
        )
        resp = requests.get(url, timeout=10)
        articles = resp.json().get("articles", [])
        for article in articles:
            text = f"{article.get('title', '')} {article.get('description', '')}"
            analysis = analyze_text(text)
            if analysis["confidence"] > 0.3:
                results.append({
                    "title":       article.get("title", ""),
                    "description": article.get("description", ""),
                    "url":         article.get("url", ""),
                    "latitude":    0.0,
                    "longitude":   0.0,
                    **analysis,
                })
    except Exception:
        pass

    return results
