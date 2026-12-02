"""Symmetric encryption for third-party tokens stored at rest (Fernet).

We keep each student's 42 access/refresh token so we can act on 42 on their
behalf (event sign-up). Those are sensitive, so they are encrypted in the
database. The key comes from ``TOKEN_ENCRYPTION_KEY`` (a Fernet key); if that
is unset we derive one from ``JWT_SECRET`` so local dev works out of the box.
"""

from __future__ import annotations

import base64
import hashlib
import logging
from functools import lru_cache

from cryptography.fernet import Fernet, InvalidToken, MultiFernet

from .config import get_settings

logger = logging.getLogger("app.crypto")


def _derived(jwt_secret: str) -> Fernet:
    digest = hashlib.sha256(jwt_secret.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def valid_fernet_key(key: str) -> bool:
    try:
        Fernet((key or "").strip().encode())
    except (ValueError, TypeError):
        return False
    return True


def _build_fernet(token_key: str, jwt_secret: str) -> MultiFernet:
    """Encrypt with ``TOKEN_ENCRYPTION_KEY`` when it's a valid key, else with a
    key derived from ``JWT_SECRET``. Decryption also accepts the derived key, so
    tokens stored before a dedicated key was set keep working. An invalid key is
    a config mistake that must not take login down: we warn and fall back."""
    key = (token_key or "").strip()
    derived = _derived(jwt_secret)
    if key:
        if valid_fernet_key(key):
            return MultiFernet([Fernet(key.encode()), derived])
        logger.warning(
            "TOKEN_ENCRYPTION_KEY is not a valid Fernet key "
            "(must be 44 url-safe base64 chars); deriving from JWT_SECRET instead."
        )
    return MultiFernet([derived])


@lru_cache
def _fernet() -> MultiFernet:
    settings = get_settings()
    return _build_fernet(settings.token_encryption_key, settings.jwt_secret)


def encrypt(plaintext: str) -> str:
    return _fernet().encrypt(plaintext.encode()).decode()


def decrypt(ciphertext: str) -> str | None:
    """Return the plaintext, or None if the value can't be decrypted."""
    try:
        return _fernet().decrypt(ciphertext.encode()).decode()
    except (InvalidToken, ValueError):
        return None
