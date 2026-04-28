"""
AI Matching Engine
Ranks volunteers for a task using skill similarity, location proximity, and rating.
Gemini 1.5 Flash is used to generate natural-language explanations for top matches.

Weights: skill 60%, proximity 30%, rating 10%
"""
import math
from typing import List, Dict, Optional


# ─── Distance helpers ─────────────────────────────────────────────────────────

def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance between two GPS points in km."""
    R = 6371
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1 - a))


# ─── Scoring components ───────────────────────────────────────────────────────

def compute_skill_score(task_skill_id: Optional[int], volunteer_skill_ids: List[int]) -> float:
    """Binary skill match: 1.0 if exact, 0.3 if any skills, 0.0 if none."""
    if task_skill_id is None:
        return 1.0
    if task_skill_id in volunteer_skill_ids:
        return 1.0
    if volunteer_skill_ids:
        return 0.3
    return 0.0


def compute_distance_score(task_lat, task_lng, vol_lat, vol_lng) -> tuple:
    """Returns (score 0-1, distance_km). Score is inverse distance normalized to 100km."""
    if None in (task_lat, task_lng, vol_lat, vol_lng):
        return 0.5, None
    dist_km = haversine(task_lat, task_lng, vol_lat, vol_lng)
    score = max(0.0, 1.0 - (dist_km / 100.0))
    return score, dist_km


# ─── Gemini explanation ───────────────────────────────────────────────────────

def _generate_match_explanation(task: Dict, volunteer: Dict, scores: Dict) -> Optional[str]:
    """
    Use Gemini to generate a one-sentence human-readable explanation for why
    this volunteer is a good match for the task.
    Returns None if Gemini is unavailable.
    """
    try:
        import sys, os
        sys.path.insert(0, os.path.dirname(__file__))
        from gemini_client import gemini_generate

        prompt = (
            f"In one concise sentence (max 20 words), explain why this volunteer is a good match for the task.\n"
            f"Task: {task.get('title', 'Emergency response task')} "
            f"(requires skill: {task.get('skill_name', 'general')})\n"
            f"Volunteer: {volunteer.get('full_name', 'Volunteer')}, "
            f"rating {volunteer.get('rating', 0)}/5, "
            f"distance {round(scores.get('distance_km') or 0, 1)}km away, "
            f"skill match {'exact' if scores.get('skill_score', 0) >= 1.0 else 'partial'}.\n"
            f"Write only the explanation sentence."
        )
        return gemini_generate(prompt)
    except Exception:
        return None


# ─── Main ranking ──────────────────────────────────────────────────────────────

def rank_volunteers(task: Dict, volunteers: List[Dict], explain_top: int = 3) -> List[Dict]:
    """
    Rank volunteers for a task.

    Weights: skill 60%, proximity 30%, rating 10%

    task: {required_skill_id, latitude, longitude, title?, skill_name?}
    volunteers: [{id, full_name, skill_ids, latitude, longitude, rating}]
    explain_top: number of top matches to generate Gemini explanations for

    returns: sorted list of {volunteer_id, full_name, skill_score, distance_km,
                              rating, total_score, explanation?}
    """
    results = []
    for vol in volunteers:
        skill_score = compute_skill_score(
            task.get("required_skill_id"),
            vol.get("skill_ids", [])
        )
        prox_score, dist_km = compute_distance_score(
            task.get("latitude"), task.get("longitude"),
            vol.get("latitude"), vol.get("longitude")
        )
        rating = vol.get("rating", 0.0)
        rating_score = rating / 5.0

        total_score = (skill_score * 0.6) + (prox_score * 0.3) + (rating_score * 0.1)
        results.append({
            "volunteer_id": vol["id"],
            "full_name":    vol.get("full_name", ""),
            "skill_score":  round(skill_score, 3),
            "distance_km":  round(dist_km, 2) if dist_km is not None else None,
            "rating":       rating,
            "total_score":  round(total_score, 4),
            "_vol_data":    vol,  # temp field for explanation generation
        })

    results.sort(key=lambda x: x["total_score"], reverse=True)
    top_results = results[:10]

    # Generate Gemini explanations for the top N matches
    for i, r in enumerate(top_results[:explain_top]):
        explanation = _generate_match_explanation(
            task, r["_vol_data"],
            {"skill_score": r["skill_score"], "distance_km": r["distance_km"]}
        )
        if explanation:
            r["explanation"] = explanation

    # Remove temp field
    for r in top_results:
        r.pop("_vol_data", None)

    return top_results
