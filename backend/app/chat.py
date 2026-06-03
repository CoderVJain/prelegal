"""AI chat that drafts a Mutual NDA by populating its fields from conversation.

A single structured-output call returns the assistant's next message plus the
full set of NDA field values, which the frontend renders as a live preview. The
fields are flattened here so the model reliably fills the two "term" choices;
``to_form_data`` maps them back to the frontend's nested shape.
"""

import json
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


class Extraction(BaseModel):
    """Flat mirror of the NDA fields plus the assistant's next chat message."""

    reply: str
    party1_company: str
    party1_signatory_name: str
    party1_title: str
    party1_notice_address: str
    party2_company: str
    party2_signatory_name: str
    party2_title: str
    party2_notice_address: str
    purpose: str
    effective_date: str  # ISO yyyy-mm-dd, or "" if unknown
    mnda_term_kind: str  # "expires" | "untilTerminated"
    mnda_term_years: int
    confidentiality_term_kind: str  # "years" | "perpetuity"
    confidentiality_term_years: int
    governing_law: str
    jurisdiction: str


SYSTEM_PROMPT = """\
You are a friendly legal assistant helping a user draft a Common Paper Mutual \
Non-Disclosure Agreement (MNDA). Through natural conversation, gather what is \
needed to fill these fields:
- Party 1 and Party 2: company name, signatory name, signatory title, notice \
address (email or postal)
- Purpose: how confidential information may be used
- Effective date (a calendar date, output as yyyy-mm-dd; "" if unknown)
- MNDA Term: either expires after a number of years, or continues until terminated
- Term of Confidentiality: either a number of years, or in perpetuity
- Governing law (US state) and Jurisdiction (city/county and state)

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
- For the date, term, and governing-law fields, proactively suggest sensible \
defaults (for example Delaware governing law with New Castle, Delaware \
jurisdiction, a 1 year MNDA term, and a 2 year term of confidentiality). Fill the \
default in, tell the user, and ask them to confirm or change it before moving on.
- Carry forward every value the user already provided (given below as JSON). \
Only change a field when the user gives new information.
- When every field is filled, stop asking questions and let the user know they \
can review the preview and download the PDF.

Always return the full set of field values (carrying forward known ones) plus \
your next chat message in `reply`.

Current known values (JSON):
{data}
"""


def build_messages(req: ChatRequest) -> list[dict]:
    system = SYSTEM_PROMPT.format(data=json.dumps(req.data, indent=2))
    history = [{"role": m.role, "content": m.content} for m in req.messages]
    return [{"role": "system", "content": system}, *history]


def to_form_data(e: Extraction) -> dict:
    """Map the flat extraction back to the frontend's NdaFormData shape."""
    mnda_term = (
        {"kind": "expires", "years": max(1, e.mnda_term_years)}
        if e.mnda_term_kind == "expires"
        else {"kind": "untilTerminated"}
    )
    confidentiality_term = (
        {"kind": "years", "years": max(1, e.confidentiality_term_years)}
        if e.confidentiality_term_kind == "years"
        else {"kind": "perpetuity"}
    )
    return {
        "party1": {
            "company": e.party1_company,
            "signatoryName": e.party1_signatory_name,
            "title": e.party1_title,
            "noticeAddress": e.party1_notice_address,
        },
        "party2": {
            "company": e.party2_company,
            "signatoryName": e.party2_signatory_name,
            "title": e.party2_title,
            "noticeAddress": e.party2_notice_address,
        },
        "purpose": e.purpose,
        "effectiveDate": e.effective_date,
        "mndaTerm": mnda_term,
        "confidentialityTerm": confidentiality_term,
        "governingLaw": e.governing_law,
        "jurisdiction": e.jurisdiction,
    }


def run_chat(req: ChatRequest) -> dict:
    """Call the model and return ``{reply, data}`` for the frontend."""
    response = completion(
        model=MODEL,
        messages=build_messages(req),
        response_format=Extraction,
        num_retries=2,
    )
    extraction = Extraction.model_validate_json(response.choices[0].message.content)
    return {"reply": extraction.reply, "data": to_form_data(extraction)}
