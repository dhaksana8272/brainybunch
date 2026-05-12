from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.models.db import engine
from app.models import claim_model, user_model

from app.routes import upload, process, score, gst
from app.routes.auth import router as auth_router
from app.routes.claims import router as claims_router
from app.routes.verification_routes import router as verify_router
from app.utils.schedular import start_scheduler
from app.routes import email_route
from app.routes import auth, claims, upload, email_route
from app.routes.ocr_route import router as ocr_router
from app.routes.cost import router as cost_router  

app = FastAPI(title="Fraud Detection System")

# ── CORS — allow React frontend ───────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Create DB tables ──────────────────────────────────────────────────────────
claim_model.Base.metadata.create_all(bind=engine)
user_model.Base.metadata.create_all(bind=engine)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(claims_router)
app.include_router(upload.router)
app.include_router(process.router)
app.include_router(score.router)
app.include_router(email_route.router)
app.include_router(gst.router)
app.include_router(verify_router)
app.include_router(email_route.router)
app.include_router(ocr_router)
app.include_router(cost_router)


# ── Background tasks ──────────────────────────────────────────────────────────
@app.on_event("startup")
def start_background_tasks():
    start_scheduler()

@app.get("/")
def root():
    return {"message": "Fraud Detection API Running"}

print("DB Connected Successfully")