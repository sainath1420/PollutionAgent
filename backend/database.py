"""Database connection and session management for Supabase."""
import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import Column, String, DateTime, Text, Integer
from datetime import datetime
import json
from typing import AsyncGenerator
from fastapi import HTTPException

# Get database URL from environment
DATABASE_URL = os.getenv("DATABASE_URL")

# Don't raise error at import time - let it fail gracefully when actually used
# This allows the app to start even if DATABASE_URL is not configured
if not DATABASE_URL:
    print("Warning: DATABASE_URL not set. Database features will be disabled.")
    engine = None
    AsyncSessionLocal = None
else:
    # Convert postgres:// to postgresql+asyncpg:// for async support
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1)
    elif DATABASE_URL.startswith("postgresql://"):
        DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

    # Create async engine
    # Disable prepared statements for pgbouncer compatibility (Supabase connection pooling)
    # Note: Supabase uses pgbouncer which doesn't support prepared statements
    engine = create_async_engine(
        DATABASE_URL,
        echo=False,
        connect_args={
            "statement_cache_size": 0,  # Disable prepared statement cache for pgbouncer
            "server_settings": {
                "jit": "off"
            },
        },
        pool_pre_ping=True,  # Verify connections before using them
    )

    # Create async session factory
    AsyncSessionLocal = async_sessionmaker(
        engine,
        class_=AsyncSession,
        expire_on_commit=False
    )

# Base class for models
Base = declarative_base()


class TripSession(Base):
    """Trip session model for storing travel queries and results."""
    __tablename__ = "trip_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Trip metadata
    title = Column(String, nullable=True)  # Generated title like "Home to Office"
    origin = Column(String, nullable=True)  # Origin address
    destination = Column(String, nullable=True)  # Destination address
    
    # Full travel data as JSON
    travel_data = Column(Text, nullable=False)  # JSON string of the full travel response
    
    # Summary fields for quick display
    route_count = Column(Integer, default=0)
    recommended_route_id = Column(String, nullable=True)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Get database session."""
    if not AsyncSessionLocal:
        from fastapi import HTTPException
        raise HTTPException(status_code=503, detail="Database not configured")
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """Initialize database tables."""
    if not engine:
        print("Skipping database initialization: DATABASE_URL not configured")
        return
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        # Tables might already exist, which is fine
        print(f"Note: Database initialization: {str(e)}")

