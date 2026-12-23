
from pydantic import BaseModel, Field


class GitHubScanRequest(BaseModel):
    repo_url: str = Field(
        min_length=1,
        max_length=500,
        description="Public GitHub repository URL"
    )
