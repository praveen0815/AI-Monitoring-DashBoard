from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.v1.conversations import router as conversation_router
from app.api.v1.employee import router as employee_router
from app.api.v1.management import router as management_router
from app.core.config import settings
from app.core.database import SessionLocal, engine
from app.core.errors import register_exception_handlers
from app.models import Base
from app.seed.demo_data import seed_demo
from app.services.telephony import build_telephony


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.telephony = build_telephony(settings.calling_provider)
    if settings.auto_create_schema:
        Base.metadata.create_all(bind=engine)
    if settings.seed_demo_data:
        db = SessionLocal()
        try:
            seed_demo(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title="IntalksAI Calling Management API",
    version="1.0.0",
    description=(
        "Independent APIs for chairman-to-employee calls and employee-to-customer calls. "
        "This service does not replace the dashboard's simulated in-browser calling flow."
    ),
    lifespan=lifespan,
)
register_exception_handlers(app)
app.include_router(management_router, prefix="/api/v1")
app.include_router(employee_router, prefix="/api/v1")
app.include_router(conversation_router, prefix="/api/v1")


@app.get("/api/v1/health", tags=["Health"])
def health() -> dict:
    return {"status": "ok", "module": "calling", "telephony_provider": settings.calling_provider}
