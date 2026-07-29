"""
Reinforcement Learning Agent: UCB (Upper Confidence Bound) Bandit
Personalizes content depth, pacing, and style intensity per user.

State: (topic_cluster, skill_level, learning_style, quiz_perf_bucket)
Action: content variant (e.g., depth=1-3, style_intensity=0-2, pace=slow/normal/fast)
Reward: quiz score improvement + day completion
"""
import json
import math
import random
from typing import Dict, Any, Optional


# Content variant actions the RL agent can choose
ACTIONS = [
    {"depth": 1, "style_intensity": 0, "pace": "slow",   "extra_examples": False},
    {"depth": 1, "style_intensity": 1, "pace": "normal", "extra_examples": False},
    {"depth": 2, "style_intensity": 1, "pace": "normal", "extra_examples": True},
    {"depth": 2, "style_intensity": 2, "pace": "normal", "extra_examples": True},
    {"depth": 3, "style_intensity": 2, "pace": "fast",   "extra_examples": True},
    {"depth": 3, "style_intensity": 2, "pace": "fast",   "extra_examples": False},
]


def _get_state_key(topic: str, skill_level: str, learning_style: str, quiz_avg: float) -> str:
    """Discretize continuous values into a hashable state key."""
    # Cluster topic by keyword groups
    topic_lower = topic.lower()
    if any(w in topic_lower for w in ["python", "javascript", "programming", "coding", "software"]):
        topic_cluster = "programming"
    elif any(w in topic_lower for w in ["math", "statistics", "calculus", "algebra"]):
        topic_cluster = "math"
    elif any(w in topic_lower for w in ["ml", "ai", "machine learning", "neural", "deep"]):
        topic_cluster = "ai_ml"
    elif any(w in topic_lower for w in ["design", "ux", "ui", "figma"]):
        topic_cluster = "design"
    else:
        topic_cluster = "general"

    # Bucket quiz avg
    if quiz_avg >= 85:
        perf = "high"
    elif quiz_avg >= 60:
        perf = "mid"
    else:
        perf = "low"

    skill = skill_level.lower()
    style = learning_style.lower()

    return f"{topic_cluster}|{skill}|{style}|{perf}"


class UCBBandit:
    """Upper Confidence Bound (UCB1) multi-armed bandit."""

    def __init__(self, rl_state: Dict[str, Any]):
        """Load existing state or initialize fresh."""
        self.q_table: Dict[str, list] = rl_state.get("q_table", {})  # state -> [reward_sum per action]
        self.n_table: Dict[str, list] = rl_state.get("n_table", {})  # state -> [count per action]
        self.t: int = rl_state.get("t", 0)  # total pulls

    def select_action(self, state_key: str) -> int:
        """Choose action using UCB1 formula for exploration-exploitation balance."""
        n_actions = len(ACTIONS)

        if state_key not in self.n_table:
            self.n_table[state_key] = [0] * n_actions
            self.q_table[state_key] = [0.0] * n_actions

        counts = self.n_table[state_key]
        values = self.q_table[state_key]

        # If any action untried, try it first (exploration)
        for i, c in enumerate(counts):
            if c == 0:
                return i

        # UCB1 formula: Q(a) + sqrt(2 * ln(t) / N(a))
        self.t = max(self.t, 1)
        ucb_scores = [
            values[i] + math.sqrt(2 * math.log(self.t) / counts[i])
            for i in range(n_actions)
        ]
        return int(ucb_scores.index(max(ucb_scores)))

    def update(self, state_key: str, action_idx: int, reward: float):
        """Update Q-value using incremental mean."""
        if state_key not in self.n_table:
            self.n_table[state_key] = [0] * len(ACTIONS)
            self.q_table[state_key] = [0.0] * len(ACTIONS)

        self.n_table[state_key][action_idx] += 1
        self.t += 1
        n = self.n_table[state_key][action_idx]
        old_q = self.q_table[state_key][action_idx]
        # Incremental mean update: Q ← Q + (reward - Q) / n
        self.q_table[state_key][action_idx] = old_q + (reward - old_q) / n

    def to_dict(self) -> Dict[str, Any]:
        return {
            "q_table": self.q_table,
            "n_table": self.n_table,
            "t": self.t
        }


def get_rl_recommendation(
    rl_state_json: str,
    topic: str,
    skill_level: str,
    learning_style: str,
    quiz_avg: float = 50.0
) -> Dict[str, Any]:
    """
    Given a user's RL state, recommend the best content variant for their next day.
    Returns action parameters to be used by the content generator.
    """
    try:
        rl_state = json.loads(rl_state_json) if rl_state_json else {}
    except Exception:
        rl_state = {}

    bandit = UCBBandit(rl_state)
    state_key = _get_state_key(topic, skill_level, learning_style, quiz_avg)
    action_idx = bandit.select_action(state_key)
    action = ACTIONS[action_idx]

    return {
        "action_idx": action_idx,
        "state_key": state_key,
        "depth": action["depth"],
        "style_intensity": action["style_intensity"],
        "pace": action["pace"],
        "extra_examples": action["extra_examples"],
        "rl_state": bandit.to_dict()
    }


def update_rl_after_day(
    rl_state_json: str,
    state_key: str,
    action_idx: int,
    quiz_score: int,
    completed: bool
) -> str:
    """
    Called after a learner completes a day. Updates the bandit with reward.
    Returns new rl_state JSON string.
    """
    try:
        rl_state = json.loads(rl_state_json) if rl_state_json else {}
    except Exception:
        rl_state = {}

    bandit = UCBBandit(rl_state)

    # Reward: normalized quiz score (0-1) + completion bonus
    reward = (quiz_score / 100.0) * 0.8 + (0.2 if completed else 0.0)
    bandit.update(state_key, action_idx, reward)

    return json.dumps(bandit.to_dict())


def get_recommended_next_topic(
    rl_state_json: str,
    current_topic: str,
    skill_level: str
) -> Optional[str]:
    """
    Suggests what the learner should study next based on their performance.
    Uses simple heuristics + best-performing content areas.
    """
    try:
        rl_state = json.loads(rl_state_json) if rl_state_json else {}
    except Exception:
        rl_state = {}

    q_table = rl_state.get("q_table", {})
    if not q_table:
        return None

    # Find the state with highest average Q-value
    best_state = max(q_table, key=lambda s: max(q_table[s]) if q_table[s] else 0, default=None)
    if not best_state:
        return None

    # Extract topic cluster from best state
    parts = best_state.split("|")
    if parts:
        cluster_map = {
            "programming": f"Advanced {current_topic} Patterns",
            "math": "Applied Mathematics for Engineers",
            "ai_ml": "Deep Learning & Neural Networks",
            "design": "Advanced UX Research Methods",
            "general": f"Mastery Review: {current_topic}",
        }
        return cluster_map.get(parts[0], f"Advanced {current_topic}")

    return None
