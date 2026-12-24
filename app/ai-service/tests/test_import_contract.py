import pytest
from optimizer import optimize


@pytest.mark.parametrize("change,reason", [
    ({"candidates": [1, 1]}, "Duplicate candidate"),
    ({"opportunities": [{"id": 2, "capacity": 1}]*2}, "Duplicate opportunity"),
    ({"pairs": [{"c": 1, "i": 2, "score": 90}]*2}, "Duplicate candidate-opportunity"),
    ({"candidates": [5]}, "unknown"),
    ({"opportunities": []}, "unknown"),
    ({"params": {"maxTimeSeconds": float("inf")}}, "budget"),
])
def test_invalid_import_has_no_partial_allocation(change, reason):
    body = {"candidates": [1], "opportunities": [{"id": 2, "capacity": 1}],
            "pairs": [{"c": 1, "i": 2, "score": 90}]}
    result = optimize({**body, **change})
    assert result["status"] == "MODEL_INVALID"
    assert reason in result["metadata"]["error"]
    assert result["global"] == result["greedy"] == []
