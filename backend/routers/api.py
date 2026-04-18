from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from models.database import MonthlyData, ClosedMonth, Partner, PartnerExpense
from config.database import get_db
import calendar

router = APIRouter(prefix="/api", tags=["API"])

@router.get("/month-data/{year}/{month}")
def get_month_data(year: int, month: int, db: Session = Depends(get_db)):
    # جلب البيانات مرتبة حسب اليوم (day)
    data = db.query(MonthlyData).filter(
        MonthlyData.year == year,
        MonthlyData.month == month
    ).order_by(MonthlyData.day).all()  # <-- مهم: order_by
    
    if not data:
        days_in_month = calendar.monthrange(year, month)[1]
        for day in range(1, days_in_month + 1):
            new_data = MonthlyData(year=year, month=month, day=day)
            db.add(new_data)
        db.commit()
        data = db.query(MonthlyData).filter(
            MonthlyData.year == year,
            MonthlyData.month == month
        ).order_by(MonthlyData.day).all()
    
    return data

@router.put("/update-day/{year}/{month}/{day}")
def update_day(year: int, month: int, day: int, revenue: float = 0, expense: float = 0, note: str = "", db: Session = Depends(get_db)):
    record = db.query(MonthlyData).filter(
        MonthlyData.year == year,
        MonthlyData.month == month,
        MonthlyData.day == day
    ).first()
    
    if record:
        if record.is_closed:
            raise HTTPException(status_code=400, detail="لا يمكن تعديل شهر مغلق")
        record.revenue = revenue
        record.expense = expense
        record.note = note
        db.commit()
    
    return {"message": "تم التحديث"}

@router.get("/partner-expenses/{year}/{month}")
def get_partner_expenses(year: int, month: int, db: Session = Depends(get_db)):
    expenses = db.query(PartnerExpense).filter(
        PartnerExpense.year == year,
        PartnerExpense.month == month
    ).order_by(PartnerExpense.day).all()
    return expenses

@router.put("/update-partner-expense/{year}/{month}/{day}/{partner_id}")
def update_partner_expense(year: int, month: int, day: int, partner_id: int, amount: float = 0, note: str = "", db: Session = Depends(get_db)):
    record = db.query(PartnerExpense).filter(
        PartnerExpense.year == year,
        PartnerExpense.month == month,
        PartnerExpense.day == day,
        PartnerExpense.partner_id == partner_id
    ).first()
    
    if record:
        record.amount = amount
        record.note = note
    else:
        record = PartnerExpense(
            year=year,
            month=month,
            day=day,
            partner_id=partner_id,
            amount=amount,
            note=note
        )
        db.add(record)
    
    db.commit()
    return {"message": "تم التحديث"}

@router.post("/close-month/{year}/{month}")
def close_month(year: int, month: int, db: Session = Depends(get_db)):
    existing = db.query(ClosedMonth).filter(
        ClosedMonth.year == year,
        ClosedMonth.month == month
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="الشهر مغلق بالفعل")
    
    month_data = db.query(MonthlyData).filter(
        MonthlyData.year == year,
        MonthlyData.month == month
    ).all()
    
    total_revenue = sum(d.revenue for d in month_data)
    total_expense = sum(d.expense for d in month_data)
    profit = total_revenue - total_expense
    
    partners = db.query(Partner).all()
    
    for partner in partners:
        partner_profit = profit * (partner.percentage / 100)
        partner.balance += partner_profit
    
    closed_month = ClosedMonth(
        year=year,
        month=month,
        total_revenue=total_revenue,
        total_expense=total_expense,
        profit=profit
    )
    db.add(closed_month)
    
    for data in month_data:
        data.is_closed = True
    
    db.commit()
    
    return {
        "message": f"تم إغلاق شهر {month}/{year}",
        "total_revenue": total_revenue,
        "total_expense": total_expense,
        "profit": profit,
        "partners_profit": [
            {"name": p.name, "profit": profit * (p.percentage / 100)}
            for p in partners
        ]
    }

@router.get("/partners")
def get_partners(db: Session = Depends(get_db)):
    return db.query(Partner).all()

@router.get("/closed-months")
def get_closed_months(db: Session = Depends(get_db)):
    return db.query(ClosedMonth).order_by(ClosedMonth.year.desc(), ClosedMonth.month.desc()).all()

@router.post("/update-partner-balance/{partner_id}")
def update_partner_balance(partner_id: int, amount: float, db: Session = Depends(get_db)):
    partner = db.query(Partner).filter(Partner.id == partner_id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="الشريك غير موجود")
    
    partner.balance += amount
    db.commit()
    
    return {"message": "تم تحديث الرصيد", "new_balance": partner.balance}

@router.get("/closed-months")
def get_closed_months(db: Session = Depends(get_db)):
    return db.query(ClosedMonth).order_by(ClosedMonth.year.desc(), ClosedMonth.month.desc()).all()
