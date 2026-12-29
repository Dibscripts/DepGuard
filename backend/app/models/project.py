
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey, text
from sqlalchemy.sql import func

from app.db.database import Base
from sqlalchemy.orm import relationship


class Project(Base):

    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)

    workspace_id = Column(Integer, ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_user_id = Column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)

    name = Column(String(100), nullable=False)

    description = Column(Text, nullable=True)

    repository_url = Column(String(500), nullable=True)

    is_archived = Column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("0")
    )

    scans = relationship(
    "Scan",
    back_populates="project"
)

    created_at = Column(
        DateTime,
        server_default=func.current_timestamp()
    )
