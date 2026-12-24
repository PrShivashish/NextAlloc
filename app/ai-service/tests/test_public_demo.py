from itertools import product

from fastapi.testclient import TestClient
from public_demo import app, scenario, SCORES


def test_every_public_capacity_combination():
    for caps in product(range(5), repeat=3):
        result = scenario(*caps)
        assert len(result["global"]) >= len(result["greedy"])
        for assignments in (result["global"], result["greedy"]):
            assert len({a["c"] for a in assignments}) == len(assignments)
            for i, limit in enumerate(caps):
                assert sum(a["i"] == i for a in assignments) <= limit
            for a in assignments:
                assert SCORES[a["c"]][a["i"]] == a["score"] > 0


def test_isolated_demo():
    client = TestClient(app)
    res = client.get("/scenario?web=1&data=4&cloud=3").json()
    assert len(res["global"]) == 8
    assert len(res["greedy"]) == 7
    assert client.get("/scenario?web=-1").status_code == 422
    assert client.get("/scenario?data=5").status_code == 422
    assert client.post("/optimize", json={}).status_code == 404
    assert client.get("/").status_code == 200
