from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Partner(Base):
    __tablename__ = "partners"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    percentage = Column(Float, nullable=False)
    balance = Column(Float, default=0.0)
    role = Column(String(50), default="viewer")

class MonthlyData(Base):
    __tablename__ = "monthly_data"
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    day = Column(Integer, nullable=False)
    revenue = Column(Float, default=0.0)
    expense = Column(Float, default=0.0)
    note = Column(String(500), nullable=True)
    is_closed = Column(Boolean, default=False)

class ClosedMonth(Base):
    __tablename__ = "closed_months"
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    total_revenue = Column(Float, default=0.0)
    total_expense = Column(Float, default=0.0)
    profit = Column(Float, default=0.0)
    closed_at = Column(DateTime, default=datetime.utcnow)

class PartnerExpense(Base):
    __tablename__ = "partner_expenses"
    id = Column(Integer, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    day = Column(Integer, nullable=False)
    partner_id = Column(Integer, nullable=False)
    amount = Column(Float, default=0.0)
    note = Column(String(500), nullable=True)
