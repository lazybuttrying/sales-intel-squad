from operator import add
from typing import Annotated, TypedDict


class EmailDraft(TypedDict):
    subject: str
    subject_alt: str
    body: str


class SequenceStep(TypedDict):
    day: int
    subject: str
    body: str


class AgentState(TypedDict, total=False):
    url: str
    tone_samples: list[str]
    sender_name: str
    sender_company: str
    sender_offer: str
    template_id: str
    next_action: str
    company_context: str
    persona_context: str
    recipient_email: str
    recipient_location: str
    recipient_country: str
    recipient_first_name: str
    recipient_full_name: str
    recipient_title: str
    recipient_company: str
    industry: str
    is_marketing: bool
    draft_email: EmailDraft
    sequence: list[SequenceStep]
    steps: Annotated[list[dict], add]
    done: bool
    loop_count: int
