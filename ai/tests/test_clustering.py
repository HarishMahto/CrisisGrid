import pytest
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ocr_clustering import cluster_text

def test_cluster_needs_basic():
    text = "We need urgent medical supplies and doctors. People are sick and there is no clean water. Water bottles are required."
    clusters = cluster_text(text)
    
    assert "healthcare" in clusters
    assert "water" in clusters
    assert clusters["healthcare"] > 0
    assert clusters["water"] > 0
    # Values should sum to roughly 1.0 (with a tiny delta for rounding)
    assert sum(clusters.values()) == pytest.approx(1.0, 0.01)
