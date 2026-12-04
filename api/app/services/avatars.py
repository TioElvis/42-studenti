"""Funny profile pictures, served by DiceBear.

The seed is random, so nothing about the student (login, name) is sent to the
external service. The chosen style is not stored on its own.
"""

from __future__ import annotations

import secrets
from urllib.parse import urlencode

from ..models.enums import AvatarStyle

_BASE = "https://api.dicebear.com/9.x"

# Silly expressions shared by the two human looks.
_FACE = {
    "eyes": "happy,hearts,squint,surprised,wink,winkWacky,xDizzy",
    "mouth": "eating,grimace,screamOpen,smile,tongue,twinkle",
    "accessoriesProbability": "60",
}

_HUMAN = {
    AvatarStyle.MALE: {
        "top": "dreads01,shaggyMullet,shortCurly,shortFlat,shortWaved,sides,theCaesar",
        "facialHairProbability": "70",
    },
    AvatarStyle.FEMALE: {
        "top": "bigHair,bob,bun,curly,curvy,longButNotTooLong,miaWallace,straight01",
        "facialHairProbability": "0",
    },
}

_SURPRISE_SETS = ("bottts", "fun-emoji")


def funny_avatar_url(style: AvatarStyle) -> str:
    """A new random picture in the requested style."""
    params = {"seed": secrets.token_hex(8)}
    if style is AvatarStyle.SURPRISE:
        collection = secrets.choice(_SURPRISE_SETS)
    else:
        collection = "avataaars"
        params |= _FACE | _HUMAN[style]
    return f"{_BASE}/{collection}/svg?{urlencode(params, safe=',')}"
