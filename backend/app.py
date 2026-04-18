from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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
