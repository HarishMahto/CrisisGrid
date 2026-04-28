import pytest
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from crisis_nlp import analyze_text

def test_detect_crisis_basic():
    text = "A severe flood has struck the coastal city, leaving thousands homeless and requiring urgent medical attention."
    result = analyze_text(text)
    
    assert result["crisis_type"] == "flood"
    assert result["severity"] in ["high", "critical"]
    assert "flood" in result["keywords_found"]

def test_detect_crisis_none():
    text = "The city is hosting a wonderful summer festival this weekend."
    result = analyze_text(text)
    
    assert result["crisis_type"] == "other"
    assert result["severity"] == "low"
