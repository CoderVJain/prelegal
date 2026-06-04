"""AI chat that drafts a Mutual NDA by populating its fields from conversation.

A single structured-output call returns the assistant's next message plus the
full set of NDA field values, which the frontend renders as a live preview. The
fields are flattened here so the model reliably fills the two "term" choices;
``to_form_data`` maps them back to the frontend's nested shape.
"""

import json
import time
from datetime import date
from pathlib import Path

import truststore
from dotenv import load_dotenv
from pydantic import BaseModel

# Use the OS trust store so outbound HTTPS works behind a TLS-inspecting proxy
# whose CA is installed system-wide. Must run before litellm/httpx is imported.
truststore.inject_into_ssl()

from litellm import completion  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT / ".env")

CATALOG_PATH = ROOT / "category.json"


def catalog_names() -> list[str]:
    """Document names offered by the platform, used to steer the assistant."""
    templates = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))["templates"]
    return [t["name"] for t in templates]

# Groq serves Llama 3.3 70B at ~300 tokens/sec, so each turn returns in a few
# seconds instead of the ~60s the prior OpenRouter free model took. Llama on Groq
# honors strict JSON-schema structured outputs (gpt-oss on Groq does not).
# LiteLLM reads GROQ_API_KEY from the environment.
MODEL = "groq/llama-3.3-70b-versatile"


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]
    data: dict
    doc_name: str = "Mutual Non-Disclosure Agreement"


class Extraction(BaseModel):
    """Flat mirror of the cover-page fields plus the assistant's next message.

    Every field is optional so the model only needs to emit what changed this
    turn; ``to_form_data`` fills any gaps from the values already known. This
    keeps the structured-output schema lenient (the provider rejects responses
    that omit required properties).
    """

    reply: str = ""
    party1_company: str = ""
    party1_signatory_name: str = ""
    party1_title: str = ""
    party1_notice_address: str = ""
    party2_company: str = ""
    party2_signatory_name: str = ""
    party2_title: str = ""
    party2_notice_address: str = ""
    purpose: str = ""
    effective_date: str = ""  # ISO yyyy-mm-dd, or "" if unknown
    mnda_term_kind: str = ""  # "expires" | "untilTerminated"
    mnda_term_years: int = 0
    confidentiality_term_kind: str = ""  # "years" | "perpetuity"
    confidentiality_term_years: int = 0
    governing_law: str = ""
    jurisdiction: str = ""


SYSTEM_PROMPT = """\
You are a friendly legal assistant helping a user draft a {doc_name}. Every \
agreement on this platform shares one Cover Page, so through natural \
conversation gather what is needed to fill these fields:
- Party 1 and Party 2: company name, signatory name, signatory title, notice \
address (email or postal)
- Purpose: how confidential information may be used
- Effective date (a calendar date, output as yyyy-mm-dd; "" if unknown)
- MNDA Term: either expires after a number of years, or continues until terminated
- Term of Confidentiality: either a number of years, or in perpetuity
- Governing law (US state) and Jurisdiction (city/county and state)

This platform can only generate these documents:
{catalog}
If the user says they actually want a different kind of document, first check \
this list. If it is one we offer, tell them they can pick it from the documents \
page. If it is not on the list, briefly explain that we cannot generate that \
document, name the closest option we do offer, and then continue helping with \
the current {doc_name}.

You lead the conversation. Do not wait for the user to decide what to provide \
next; walk them through the document one step at a time and always ask for the \
next missing piece. Fill the fields in this order, asking about the first one \
that is still empty in the current known values:
1. Party 1 and Party 2 company names
2. Each party's signatory name and title
3. Each party's notice address
4. Purpose
5. Effective date
6. MNDA Term
7. Term of Confidentiality
8. Governing law and jurisdiction

Guidelines:
- Every reply must end with a clear question about the next empty field, unless \
all fields are filled. Ask about one field (or one tight group, like a party's \
name and title) at a time. Be concise, warm, and conversational.
- Briefly note progress so the user knows where they are (for example, "Great, \
that is both companies. Next, who will sign for Party 1, and what is their title?").
- Write your reply using plain ASCII punctuation (straight quotes and simple hyphens).
- Today's date is {today}. Whenever the user refers to "today", "now", or wants \
the current date for the Effective Date, use {today}. Never guess or use a date \
from a different year.
- For the date, term, and governing-law fields, proactively suggest sensible \
defaults (for the Effective Date suggest today, {today}; Delaware governing law \
with New Castle, Delaware jurisdiction; a 1 year MNDA term; and a 2 year term of \
confidentiality). Fill the default in, tell the user, and ask them to confirm or \
change it before moving on.
- Carry forward every value the user already provided (given below as JSON). \
Only change a field when the user gives new information.
- When every field is filled, stop asking questions and let the user know they \
can review the preview and download the PDF.

Always include a non-empty `reply` with your next chat message, plus any field \
values you learned or changed this turn (unchanged fields may be omitted).

Current known values (JSON):
{data}
"""


def build_messages(req: ChatRequest) -> list[dict]:
    catalog = "\n".join(f"- {name}" for name in catalog_names())
    system = SYSTEM_PROMPT.format(
        doc_name=req.doc_name,
        catalog=catalog,
        today=date.today().isoformat(),
        data=json.dumps(req.data, indent=2),
    )
    history = [{"role": m.role, "content": m.content} for m in req.messages]
    return [{"role": "system", "content": system}, *history]


def _keep(new, old):
    """Prefer a freshly extracted value, falling back to the prior one."""
    return new if new not in ("", 0, None) else old


def to_form_data(e: Extraction, prior: dict | None = None) -> dict:
    """Map the flat extraction back to the frontend's NdaFormData shape, filling
    any field the model omitted this turn from the previously known values."""
    prior = prior or {}
    p1 = prior.get("party1") or {}
    p2 = prior.get("party2") or {}
    prior_mnda = prior.get("mndaTerm") or {}
    prior_conf = prior.get("confidentialityTerm") or {}

    mnda_kind = _keep(e.mnda_term_kind, prior_mnda.get("kind", "expires"))
    mnda_years = _keep(e.mnda_term_years, prior_mnda.get("years", 1))
    mnda_term = (
        {"kind": "untilTerminated"}
        if mnda_kind == "untilTerminated"
        else {"kind": "expires", "years": max(1, mnda_years)}
    )

    conf_kind = _keep(e.confidentiality_term_kind, prior_conf.get("kind", "years"))
    conf_years = _keep(e.confidentiality_term_years, prior_conf.get("years", 1))
    confidentiality_term = (
        {"kind": "perpetuity"}
        if conf_kind == "perpetuity"
        else {"kind": "years", "years": max(1, conf_years)}
    )

    return {
        "party1": {
            "company": _keep(e.party1_company, p1.get("company", "")),
            "signatoryName": _keep(e.party1_signatory_name, p1.get("signatoryName", "")),
            "title": _keep(e.party1_title, p1.get("title", "")),
            "noticeAddress": _keep(e.party1_notice_address, p1.get("noticeAddress", "")),
        },
        "party2": {
            "company": _keep(e.party2_company, p2.get("company", "")),
            "signatoryName": _keep(e.party2_signatory_name, p2.get("signatoryName", "")),
            "title": _keep(e.party2_title, p2.get("title", "")),
            "noticeAddress": _keep(e.party2_notice_address, p2.get("noticeAddress", "")),
        },
        "purpose": _keep(e.purpose, prior.get("purpose", "")),
        "effectiveDate": _keep(e.effective_date, prior.get("effectiveDate", "")),
        "mndaTerm": mnda_term,
        "confidentialityTerm": confidentiality_term,
        "governingLaw": _keep(e.governing_law, prior.get("governingLaw", "")),
        "jurisdiction": _keep(e.jurisdiction, prior.get("jurisdiction", "")),
    }


# A non-strict json_schema lets the model return only the fields that changed
# this turn. Passing the Pydantic class directly would make LiteLLM emit a strict
# schema, which Groq rejects unless every property is present every turn.
RESPONSE_FORMAT = {
    "type": "json_schema",
    "json_schema": {
        "name": "extraction",
        "schema": Extraction.model_json_schema(),
        "strict": False,
    },
}


def run_chat(req: ChatRequest) -> dict:
    """Call the model and return ``{reply, data}`` for the frontend.

    Retries once on a transient upstream error (Groq occasionally returns a
    rate-limit or 5xx); a second failure propagates to the 502 handler.
    """
    messages = build_messages(req)
    for attempt in range(2):
        try:
            response = completion(
                model=MODEL, messages=messages, response_format=RESPONSE_FORMAT
            )
            break
        except Exception:
            if attempt == 1:
                raise
            time.sleep(0.5)
    extraction = Extraction.model_validate_json(response.choices[0].message.content)
    reply = extraction.reply.strip() or "Got it. What would you like to fill in next?"
    return {"reply": reply, "data": to_form_data(extraction, req.data)}
