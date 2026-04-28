import pytest
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from matching_engine import rank_volunteers

def test_rank_volunteers_basic():
    task = {
        "required_skill_id": 1,
        "latitude": 34.0522,
        "longitude": -118.2437
    }
    volunteers = [
        {"id": 1, "skill_ids": [1], "rating": 4.5, "latitude": 34.0522, "longitude": -118.2437},
        {"id": 2, "skill_ids": [2], "rating": 5.0, "latitude": 34.0522, "longitude": -118.2437},
        {"id": 3, "skill_ids": [1], "rating": 3.0, "latitude": 34.1522, "longitude": -118.3437}
    ]
    
    results = rank_volunteers(task, volunteers)
    assert len(results) == 3
    # ID 1 should be first: has skill, high rating, very close
    assert results[0]["volunteer_id"] == 1
    # ID 3 should be second: has skill, lower rating, further
    assert results[1]["volunteer_id"] == 3
    # ID 2 should be last: no medical skill
    assert results[2]["volunteer_id"] == 2
