"""Tests for the chat field mapping and request handling (no network calls)."""

import app.api as api
from app.chat import ChatRequest, Extraction, build_messages, to_form_data
from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)


def _extraction(**overrides) -> Extraction:
    base = dict(
        reply="ok",
        party1_company="Acme, Inc.",
        party1_signatory_name="Jane Doe",
        party1_title="CEO",
        party1_notice_address="legal@acme.com",
        party2_company="Beta LLC",
        party2_signatory_name="John Roe",
        party2_title="COO",
        party2_notice_address="legal@beta.com",
        purpose="Evaluating a partnership.",
        effective_date="2026-01-02",
        mnda_term_kind="expires",
        mnda_term_years=1,
        confidentiality_term_kind="years",
        confidentiality_term_years=2,
        governing_law="Delaware",
        jurisdiction="New Castle, Delaware",
    )
    base.update(overrides)
    return Extraction(**base)


def test_to_form_data_maps_nested_and_expires_terms():
    data = to_form_data(_extraction())
    assert data["party1"]["company"] == "Acme, Inc."
    assert data["party2"]["title"] == "COO"
    assert data["mndaTerm"] == {"kind": "expires", "years": 1}
    assert data["confidentialityTerm"] == {"kind": "years", "years": 2}
    assert data["governingLaw"] == "Delaware"


def test_to_form_data_handles_alternate_term_kinds():
    data = to_form_data(
        _extraction(
            mnda_term_kind="untilTerminated",
            confidentiality_term_kind="perpetuity",
        )
    )
    assert data["mndaTerm"] == {"kind": "untilTerminated"}
    assert data["confidentialityTerm"] == {"kind": "perpetuity"}


def test_to_form_data_clamps_years_to_at_least_one():
    data = to_form_data(_extraction(mnda_term_years=0))
    assert data["mndaTerm"]["years"] == 1


def test_build_messages_prepends_system_with_current_values():
    req = ChatRequest(
        messages=[{"role": "user", "content": "Hi"}],
        data={"governingLaw": "California"},
    )
    messages = build_messages(req)
    assert messages[0]["role"] == "system"
    assert "California" in messages[0]["content"]
    assert messages[1] == {"role": "user", "content": "Hi"}


def test_to_form_data_carries_forward_prior_when_field_omitted():
    prior = {
        "party1": {"company": "Acme", "signatoryName": "Jane"},
        "party2": {"company": "Beta"},
        "purpose": "Existing purpose",
        "governingLaw": "Delaware",
    }
    data = to_form_data(
        _extraction(party1_company="", party2_company="", purpose="", governing_law=""),
        prior,
    )
    assert data["party1"]["company"] == "Acme"
    assert data["party2"]["company"] == "Beta"
    assert data["purpose"] == "Existing purpose"
    assert data["governingLaw"] == "Delaware"


def test_run_chat_falls_back_when_reply_empty(monkeypatch):
    import app.chat as chat

    class FakeResp:
        class choices:  # noqa: N801 - minimal stand-in for the SDK response
            pass

    message = type("Msg", (), {"content": '{"party1_company": "Acme"}'})()
    FakeResp.choices = [type("Choice", (), {"message": message})()]
    monkeypatch.setattr(chat, "completion", lambda **kwargs: FakeResp)

    out = chat.run_chat(ChatRequest(messages=[], data={}))
    assert out["reply"]  # non-empty fallback even though the model returned no reply
    assert out["data"]["party1"]["company"] == "Acme"


def test_build_messages_uses_doc_name_and_lists_catalog():
    req = ChatRequest(
        messages=[{"role": "user", "content": "Hi"}],
        data={},
        doc_name="Cloud Service Agreement",
    )
    system = build_messages(req)[0]["content"]
    assert "Cloud Service Agreement" in system
    assert "Pilot Agreement" in system  # a catalog entry, proving the list is injected
    assert "cannot generate" in system  # the unsupported-document instruction


def test_build_messages_includes_todays_date():
    from datetime import date

    system = build_messages(ChatRequest(messages=[], data={}))[0]["content"]
    assert date.today().isoformat() in system


def test_chat_request_defaults_to_the_nda():
    req = ChatRequest(messages=[], data={})
    assert req.doc_name == "Mutual Non-Disclosure Agreement"


def test_chat_endpoint_returns_reply_and_data(monkeypatch):
    monkeypatch.setattr(
        api, "run_chat", lambda req: {"reply": "hello", "data": {"governingLaw": "Delaware"}}
    )
    resp = client.post("/api/chat", json={"messages": [{"role": "user", "content": "Hi"}], "data": {}})
    assert resp.status_code == 200
    assert resp.json() == {"reply": "hello", "data": {"governingLaw": "Delaware"}}


def test_chat_endpoint_surfaces_upstream_failure_as_502(monkeypatch):
    def boom(req):
        raise RuntimeError("upstream down")

    monkeypatch.setattr(api, "run_chat", boom)
    resp = client.post("/api/chat", json={"messages": [], "data": {}})
    assert resp.status_code == 502
    assert resp.json()["detail"] == "The AI service is unavailable right now."
