"""Symmetric encryption for secrets at rest (refresh tokens, etc.).

Uses Fernet (AES-128-CBC + HMAC-SHA256). The key lives in `APP_ENCRYPTION_KEY`
— a urlsafe-base64 32-byte key. Generate one with:

    python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

If the key is missing in dev we fall through with a clear warning and store
plaintext (so first-run is not blocked). Production must set it.

Stored ciphertext is prefixed with `enc:v1:` so we can detect plaintext rows
written before encryption was enabled and migrate them transparently.
"""

from __future__ import annotations

import logging
import os

from cryptography.fernet import Fernet, InvalidToken

ENC_PREFIX = "enc:v1:"
_logger = logging.getLogger(__name__)

_cached_fernet: Fernet | None = None
_warned_missing = False


def _get_fernet() -> Fernet | None:
    global _cached_fernet, _warned_missing
    if _cached_fernet is not None:
        return _cached_fernet
    key = os.environ.get("APP_ENCRYPTION_KEY", "").strip()
    if not key:
        if not _warned_missing:
            _logger.warning(
                "APP_ENCRYPTION_KEY not set — refresh tokens stored in plaintext. "
                "Generate with: python -c 'from cryptography.fernet import Fernet; "
                "print(Fernet.generate_key().decode())'"
            )
            _warned_missing = True
        return None
    try:
        _cached_fernet = Fernet(key.encode("utf-8"))
    except (ValueError, TypeError) as exc:
        raise RuntimeError(f"APP_ENCRYPTION_KEY invalid: {exc}") from exc
    return _cached_fernet


def encrypt(plaintext: str) -> str:
    """Returns enc:v1:<token>, or the original plaintext when no key configured."""
    if not plaintext:
        return plaintext
    f = _get_fernet()
    if f is None:
        return plaintext
    token = f.encrypt(plaintext.encode("utf-8")).decode("ascii")
    return f"{ENC_PREFIX}{token}"


def decrypt(value: str) -> str:
    """Reverses encrypt(). Treats anything without the prefix as legacy plaintext."""
    if not value:
        return value
    if not value.startswith(ENC_PREFIX):
        return value  # legacy plaintext row, return as-is
    f = _get_fernet()
    if f is None:
        raise RuntimeError(
            "Encrypted row found but APP_ENCRYPTION_KEY is unset. "
            "Set the key to decrypt, or delete /data/gmail_tokens.jsonl to start over."
        )
    try:
        return f.decrypt(value[len(ENC_PREFIX):].encode("ascii")).decode("utf-8")
    except InvalidToken as exc:
        raise RuntimeError(
            "Refresh token decryption failed. Wrong APP_ENCRYPTION_KEY?"
        ) from exc


def is_encrypted(value: str) -> bool:
    return bool(value) and value.startswith(ENC_PREFIX)
