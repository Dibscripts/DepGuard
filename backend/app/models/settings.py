
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.sql import func

from app.db.database import Base


class Settings(Base):
    __tablename__ = "settings"
    __table_args__ = ({"mysql_engine": "InnoDB"},)

    id = Column(Integer, primary_key=True, autoincrement=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    workspace_name = Column(
        String(100),
        nullable=False,
        default="My Workspace"
    )

    workspace_description = Column(
        Text,
        nullable=True
    )

    theme = Column(
        String(20),
        nullable=False,
        default="system"
    )

    max_file_size_mb = Column(
        Integer,
        nullable=False,
        default=1
    )

    enable_npm = Column(
        Boolean,
        nullable=False,
        default=True
    )

    enable_pypi = Column(
        Boolean,
        nullable=False,
        default=True
    )

    updated_at = Column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp()
    )
