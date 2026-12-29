from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON, Boolean, Index

from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.database import Base


class Scan(Base):

    __tablename__ = "scans"
    __table_args__ = (Index("ix_scans_workspace_deleted_at", "workspace_id", "deleted_at"),)

    id = Column(Integer, primary_key=True, index=True)

    workspace_id = Column(Integer, ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    deleted_at = Column(DateTime, nullable=True)
    deleted_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    project_id = Column(
        Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True
    )

    filename = Column(String(255), nullable=False)
    source_type = Column(String(20), nullable=False, default="UPLOAD")

    repository_url = Column(String(500), nullable=True)

    repository_branch = Column(String(255), nullable=True)

    status = Column(String(30), nullable=False, default="COMPLETED")

    total_dependencies = Column(Integer, nullable=False, default=0)

    scanned_dependencies = Column(Integer, nullable=False, default=0)

    skipped_dependencies = Column(Integer, nullable=False, default=0)

    failed_dependencies = Column(Integer, nullable=False, default=0)

    vulnerability_summary = Column(JSON, nullable=True)

    project = relationship("Project", back_populates="scans")

    created_at = Column(DateTime, server_default=func.current_timestamp())

    dependencies = relationship(
        "ScanDependency", back_populates="scan", cascade="all, delete-orphan"
    )


class ScanDependency(Base):

    __tablename__ = "scan_dependencies"

    id = Column(Integer, primary_key=True, index=True)

    scan_id = Column(
        Integer, ForeignKey("scans.id", ondelete="CASCADE"), nullable=False
    )

    package_name = Column(String(255), nullable=False)

    ecosystem = Column(String(50), nullable=False)

    declared_version = Column(String(255), nullable=False)

    dependency_type = Column(String(50), nullable=True)

    scan_status = Column(String(30), nullable=False)

    vulnerable = Column(Boolean, nullable=False, default=False)

    total_vulnerabilities = Column(Integer, nullable=False, default=0)

    license = Column(String(255), nullable=True)
    license_category = Column(String(50), nullable=True)
    license_status = Column(String(30), nullable=False, default="SKIPPED")

    scan = relationship("Scan", back_populates="dependencies")

    findings = relationship(
        "VulnerabilityFinding",
        back_populates="dependency",
        cascade="all, delete-orphan",
    )

    outdated_status = Column(String(30), nullable=False, default="SKIPPED")

    latest_version = Column(String(255), nullable=True)


class VulnerabilityFinding(Base):

    __tablename__ = "vulnerability_findings"

    id = Column(Integer, primary_key=True, index=True)

    dependency_id = Column(
        Integer, ForeignKey("scan_dependencies.id", ondelete="CASCADE"), nullable=False
    )

    vulnerability_id = Column(String(100), nullable=False)

    summary = Column(String(1000), nullable=True)

    severity = Column(String(30), nullable=False, default="UNKNOWN")

    aliases = Column(JSON, nullable=True)

    published = Column(DateTime, nullable=True)

    modified = Column(DateTime, nullable=True)

    affected_versions = Column(JSON, nullable=True)

    advisory_references = Column(JSON, nullable=True)

    dependency = relationship("ScanDependency", back_populates="findings")
