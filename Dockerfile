# المرحلة 1: بناء الواجهة الأمامية (Frontend)
FROM node:18 AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# المرحلة 2: بناء الخلفي (Backend)
FROM python:3.11-slim AS backend
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .

# نسخ الواجهة المبنية
COPY --from=frontend-build /app/frontend/build /app/frontend/build

# تشغيل السيرفر
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
