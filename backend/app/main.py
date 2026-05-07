from fastapi import FastAPI
from backend.app.routes.verification_routes import router as verify_router

app = FastAPI(title="Fraud Detection System")

app.include_router(verify_router)

@app.get("/")
def home():
    return {"message": "Fraud Detection System Running"}