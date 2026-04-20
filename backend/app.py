from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from routers import api
from models.database import Base
from config.database import engine

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Mill Accounting System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api.router)

@app.get("/")
def root():
    return {"message": "مرحباً بكم في نظام محاسبة الطاحونة"}

@app.get("/health")
async def health_check():
    return {"status": "ok"}

# خدمة الملفات الثابتة (React)
app.mount("/", StaticFiles(directory="/app/frontend/build", html=True), name="static")
