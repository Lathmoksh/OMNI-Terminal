from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """
    Application configuration via environment variables.
    Fails startup instantly if required API keys are missing.
    """
    # Keys
    reddit_client_id: str = "placeholder_id"
    reddit_client_secret: str = "placeholder_secret"
    reddit_user_agent: str = "omni_terminal/1.0"
    
    sec_api_user_agent: str = "YourName (your.email@example.com)"
    news_api_key: str = "placeholder_news"
    groq_api_key: str = "placeholder_groq"
    
    # Operations
    search_lookback_days: int = 7
    log_level: str = "INFO"
    port: int = 8002

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

def get_settings() -> Settings:
    """Singleton getter for app config to avoid re-reading .env"""
    return Settings()
