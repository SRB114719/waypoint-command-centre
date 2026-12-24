from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "WAYPOINT Command Centre"
    app_env: str = "development"
    database_url: str = "sqlite:///./waypoint.db"
    cors_origins: list[str] = ["http://localhost:5173"]
    default_user_id: str = "local-commander"


settings = Settings()
