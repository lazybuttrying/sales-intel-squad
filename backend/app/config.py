from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "sales-intel-squad"
    environment: str = "development"
    allowed_origins: list[str] = ["http://localhost:3000"]
    allowed_origin_regex: str = ""

    llm_provider: str = "anthropic"  # "anthropic" | "groq" | "openai"

    anthropic_api_key: str = ""
    groq_api_key: str = ""
    openai_api_key: str = ""
    tavily_api_key: str = ""

    mock_agents: bool = False

    smtp_host: str = "mailhog"
    smtp_port: int = 1025
    sender_email: str = "sales-intel-squad@demo.local"

    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_solo: str = ""
    stripe_price_team: str = ""
    stripe_promo_first100: str = ""
    checkout_success_url: str = "http://localhost:3000/?checkout=success"
    checkout_cancel_url: str = "http://localhost:3000/pricing?checkout=cancel"

    # Clerk — get from https://dashboard.clerk.com → API Keys
    # Issuer is https://<your-instance>.clerk.accounts.dev (or production frontend API URL)
    clerk_issuer: str = ""
    clerk_jwks_url: str = ""  # auto-derived from issuer if empty

    # Gmail OAuth (Google Cloud Console → Credentials → OAuth 2.0 Client IDs)
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/gmail/oauth/callback"
    public_app_base: str = "http://localhost:3000"
    public_api_base: str = "http://localhost:8000"

    # Shared secret required to call /gmail/poll-replies?all_users=true (cron).
    cron_secret: str = ""

    # Public reply-rate badge thresholds. We only publish the number when:
    #   sample_size >= public_min_sample
    #   reply_rate  >= public_min_reply_rate
    public_min_sample: int = 20
    public_min_reply_rate: float = 0.0


@lru_cache
def get_settings() -> Settings:
    return Settings()
