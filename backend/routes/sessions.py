"""API routes for trip sessions."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, delete
from typing import List
import uuid
import json
from datetime import datetime

from database import get_db, TripSession
from models import TripSessionCreate, TripSessionResponse

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.post("", status_code=201)
async def create_session(
    session_data: TripSessionCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new trip session."""
    try:
        # Generate unique session ID
        session_id = str(uuid.uuid4())
        
        # Extract metadata from travel_data
        travel_data = session_data.travel_data
        origin = session_data.origin
        destination = session_data.destination
        title = session_data.title
        
        # Try to extract from travel_data if not provided
        if not origin and travel_data.get("markers", {}).get("start", {}).get("label"):
            origin = travel_data["markers"]["start"]["label"]
        if not destination and travel_data.get("markers", {}).get("end", {}).get("label"):
            destination = travel_data["markers"]["end"]["label"]
        
        # Generate title if not provided
        if not title:
            if origin and destination:
                title = f"{origin} to {destination}"
            elif destination:
                title = f"Trip to {destination}"
            else:
                title = "Trip"
        
        # Count routes
        route_count = len(travel_data.get("routes", []))
        recommended_route_id = travel_data.get("recommendedRouteId")
        
        # Create session
        db_session = TripSession(
            session_id=session_id,
            title=title,
            origin=origin,
            destination=destination,
            travel_data=json.dumps(travel_data),
            route_count=route_count,
            recommended_route_id=recommended_route_id
        )
        
        db.add(db_session)
        await db.commit()
        await db.refresh(db_session)
        
        # Convert to response model
        session_response = TripSessionResponse(
            id=db_session.id,
            session_id=db_session.session_id,
            created_at=db_session.created_at,
            updated_at=db_session.updated_at,
            title=db_session.title,
            origin=db_session.origin,
            destination=db_session.destination,
            travel_data=json.loads(db_session.travel_data),
            route_count=db_session.route_count,
            recommended_route_id=db_session.recommended_route_id
        )
        
        return {"data": session_response}
        
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create session: {str(e)}")


@router.get("")
async def get_sessions(
    limit: int = 50,
    db: AsyncSession = Depends(get_db)
):
    """Get all trip sessions, ordered by most recent first."""
    try:
        result = await db.execute(
            select(TripSession)
            .order_by(desc(TripSession.created_at))
            .limit(limit)
        )
        sessions = result.scalars().all()
        
        sessions_list = [
            TripSessionResponse(
                id=session.id,
                session_id=session.session_id,
                created_at=session.created_at,
                updated_at=session.updated_at,
                title=session.title,
                origin=session.origin,
                destination=session.destination,
                travel_data=json.loads(session.travel_data),
                route_count=session.route_count,
                recommended_route_id=session.recommended_route_id
            )
            for session in sessions
        ]
        
        return {"data": sessions_list}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch sessions: {str(e)}")


@router.get("/{session_id}")
async def get_session(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get a specific trip session by session_id."""
    try:
        result = await db.execute(
            select(TripSession).where(TripSession.session_id == session_id)
        )
        session = result.scalar_one_or_none()
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        session_response = TripSessionResponse(
            id=session.id,
            session_id=session.session_id,
            created_at=session.created_at,
            updated_at=session.updated_at,
            title=session.title,
            origin=session.origin,
            destination=session.destination,
            travel_data=json.loads(session.travel_data),
            route_count=session.route_count,
            recommended_route_id=session.recommended_route_id
        )
        
        return {"data": session_response}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch session: {str(e)}")


@router.delete("/{session_id}", status_code=204)
async def delete_session(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Delete a trip session."""
    try:
        result = await db.execute(
            select(TripSession).where(TripSession.session_id == session_id)
        )
        session = result.scalar_one_or_none()
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Delete the session using SQLAlchemy async delete
        await db.execute(delete(TripSession).where(TripSession.session_id == session_id))
        await db.commit()
        
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete session: {str(e)}")

