"""
Shared LLM factory for CrewAI agents.

Adds AWS Bedrock as a first-class provider (default for the hosted deployment),
with graceful fallback to Google Gemini / OpenAI / Ollama, and built-in
rate-limit resilience (litellm retries + a process-wide concurrency guard).

AWS credentials for Bedrock are taken from the EC2 instance role via IMDS —
no keys are stored in the app. Only the region is set from config.
"""
import os
import logging
import threading

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# --- litellm global behaviour: retry on Bedrock throttling with backoff ---
try:
    import litellm
    litellm.num_retries = int(os.getenv("LLM_NUM_RETRIES", "4"))
    litellm.request_timeout = float(os.getenv("LLM_TIMEOUT", "90"))
    litellm.drop_params = True  # ignore params a given model doesn't support
except Exception as e:  # pragma: no cover - litellm always present with crewai
    logger.warning("litellm config skipped: %s", e)

# --- Bedrock region (credentials resolved from the instance role at runtime) ---
_region = getattr(settings, "aws_region", None) or "ap-south-1"
for _var in ("AWS_REGION", "AWS_REGION_NAME", "AWS_DEFAULT_REGION"):
    os.environ.setdefault(_var, _region)

# --- Process-wide concurrency guard for LLM-heavy agent work ---
_MAX_CONCURRENCY = int(getattr(settings, "llm_max_concurrency", 4) or 4)
LLM_SEMAPHORE = threading.BoundedSemaphore(_MAX_CONCURRENCY)


def using_bedrock() -> bool:
    return (getattr(settings, "llm_provider", "") or "").lower() == "bedrock"


def build_bedrock_llm():
    """Return a CrewAI LLM backed by AWS Bedrock (litellm bedrock/ route)."""
    from crewai import LLM

    model = getattr(settings, "bedrock_model_id", None) or "bedrock/in.anthropic.claude-sonnet-5"
    if not model.startswith("bedrock/"):
        model = f"bedrock/{model}"
    logger.info("Using Bedrock LLM: %s (region=%s)", model, os.environ.get("AWS_REGION"))
    # NOTE: Claude Sonnet 5 on Bedrock rejects the `temperature` param, so omit it.
    return LLM(
        model=model,
        max_tokens=2048,
    )
