"""Legal compliance footer blocks per country.

Appended to every outbound cold email to satisfy the country's anti-spam /
data-protection law. Kept separate from body generation so compliance text is
deterministic and reviewable.

Source of truth (regs): docs/cold-email/country-variations.md §4
"""

from __future__ import annotations

from typing import TypedDict


class SenderProfile(TypedDict, total=False):
    sender_name: str
    sender_company: str
    sender_email: str
    physical_address: str           # US/KR require a physical address
    business_registration: str      # KR 사업자등록번호
    impressum_url: str              # DE Impressum page URL
    wechat_id: str                  # CN
    unsubscribe_url: str            # all countries


def _unsub_en(profile: SenderProfile) -> str:
    url = profile.get("unsubscribe_url", "")
    return f"Unsubscribe: {url}" if url else "Reply STOP to unsubscribe."


def footer_kr(profile: SenderProfile, is_marketing: bool = False) -> str:
    """정보통신망법 §50 준수 footer."""
    lines: list[str] = []
    if is_marketing:
        lines.append("본 메일은 광고성 정보이며, 수신을 원하지 않으실 경우 아래 링크로 거부하실 수 있습니다.")
    else:
        lines.append("본 메일 수신을 원하지 않으실 경우 아래 링크로 수신거부가 가능합니다.")
    if biz := profile.get("business_registration"):
        lines.append(f"사업자등록번호: {biz}")
    if addr := profile.get("physical_address"):
        lines.append(f"주소: {addr}")
    if url := profile.get("unsubscribe_url"):
        lines.append(f"수신거부: {url}")
    return "\n".join(lines)


def footer_us(profile: SenderProfile) -> str:
    """CAN-SPAM Act compliant footer."""
    lines: list[str] = []
    if addr := profile.get("physical_address"):
        lines.append(addr)
    lines.append(_unsub_en(profile))
    return "\n".join(lines)


def footer_jp(profile: SenderProfile) -> str:
    """特定電子メール法 準拠 footer."""
    lines: list[str] = ["※本メールは特定電子メール法に基づく広告メールです。"]
    if company := profile.get("sender_company"):
        lines.append(f"発信者: {company}")
    if addr := profile.get("physical_address"):
        lines.append(f"住所: {addr}")
    if email := profile.get("sender_email"):
        lines.append(f"連絡先: {email}")
    if url := profile.get("unsubscribe_url"):
        lines.append(f"配信停止: {url}")
    return "\n".join(lines)


def footer_cn(profile: SenderProfile) -> str:
    """PIPL compliant footer."""
    lines: list[str] = []
    if company := profile.get("sender_company"):
        lines.append(f"发件方: {company}")
    if email := profile.get("sender_email"):
        lines.append(f"联系方式: {email}")
    if wechat := profile.get("wechat_id"):
        lines.append(f"WeChat: {wechat}")
    if url := profile.get("unsubscribe_url"):
        lines.append(f"退订: {url}")
    return "\n".join(lines)


def footer_de(profile: SenderProfile) -> str:
    """DSGVO / GDPR + ePrivacy footer. LIA (Legitimate Interest Assessment)
    basis must be linkable; Impressum is legally required for German senders.
    """
    lines: list[str] = [
        "Sie erhalten diese E-Mail auf Grundlage unseres berechtigten Interesses (Art. 6 Abs. 1 lit. f DSGVO)."
    ]
    if impressum := profile.get("impressum_url"):
        lines.append(f"Impressum: {impressum}")
    if addr := profile.get("physical_address"):
        lines.append(addr)
    if url := profile.get("unsubscribe_url"):
        lines.append(f"Abmelden: {url}")
    return "\n".join(lines)


def footer_uk(profile: SenderProfile) -> str:
    """UK GDPR + PECR (soft opt-in) footer."""
    lines: list[str] = [
        "This email is sent on the basis of legitimate business interest under UK GDPR."
    ]
    if addr := profile.get("physical_address"):
        lines.append(addr)
    lines.append(_unsub_en(profile))
    return "\n".join(lines)


def footer_sg(profile: SenderProfile) -> str:
    """PDPA + Spam Control Act footer."""
    lines: list[str] = [
        "This is a commercial electronic message sent in accordance with Singapore's Spam Control Act."
    ]
    if company := profile.get("sender_company"):
        lines.append(company)
    if addr := profile.get("physical_address"):
        lines.append(addr)
    lines.append(_unsub_en(profile))
    return "\n".join(lines)


FOOTER_BUILDERS = {
    "KR": footer_kr,
    "US": footer_us,
    "JP": footer_jp,
    "CN": footer_cn,
    "DE": footer_de,
    "UK": footer_uk,
    "SG": footer_sg,
}


def build_footer(country: str, profile: SenderProfile, **kwargs) -> str:
    builder = FOOTER_BUILDERS.get(country, footer_us)
    if country == "KR":
        return builder(profile, is_marketing=kwargs.get("is_marketing", False))
    return builder(profile)


def subject_prefix(country: str, is_marketing: bool) -> str:
    """KR: prepend (광고) prefix when marketing + no prior consent.

    Other countries currently have no prefix requirement.
    """
    if country == "KR" and is_marketing:
        return "(광고) "
    return ""
