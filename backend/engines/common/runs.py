"""Run-metadata helpers shared by all engines.

Deterministic hashing utilities + a (non-deterministic by design) run id.
No external dependencies — standard library only.
"""
from __future__ import annotations

import hashlib
import json
import uuid
from typing import Any


def run_id() -> str:
    """Opaque unique id for a single engine invocation (uuid4 hex).

    This is the ONLY intentionally non-deterministic value in the stack; it
    identifies a run and is never fed back into any computation, so engine
    outputs remain fully reproducible for a fixed spec+seed.
    """
    return uuid.uuid4().hex


def code_hash(source: str) -> str:
    """Stable short hash of an engine's source/version string.

    Given the same version string it always returns the same digest, so a
    consumer can detect when the engine behind a result has changed.
    """
    return hashlib.sha256(source.encode("utf-8")).hexdigest()[:16]


def canonical_hash(spec: dict[str, Any]) -> str:
    """Stable hash of a spec dict (sorted keys, compact separators).

    Equal specs -> equal hashes regardless of key insertion order, so a run
    can be keyed/cached on its inputs deterministically.
    """
    canonical = json.dumps(spec, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]
