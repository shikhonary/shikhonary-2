from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    omr_engine_api_key: str = ""
    pdf_render_dpi: int = 250
    max_pdf_pages: int = 120
    max_image_dim: int = 3400
    preview_width_px: int = 940
    preview_jpeg_quality: int = 76
    min_laplacian_blur_var: float = 28.0
    min_sheet_blur_var: float = 140.0
    max_batch_threads: int = 4


settings = Settings()
