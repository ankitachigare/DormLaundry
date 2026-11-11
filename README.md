# 🧺 DormLaundry — Smart Campus Hostel Laundry Platform

[![Java](https://img.shields.io/badge/Java-25-orange.svg)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-Web%20%7C%20JPA-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-blue.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Deployment-Docker%20%7C%20Render-blue.svg)](https://render.com/)
[![PWA](https://img.shields.io/badge/PWA-Ready-purple.svg)](https://web.dev/progressive-web-apps/)

An enterprise-grade, real-time campus hostel laundry scheduling and fleet management platform engineered for institutional dormitories.

---

## 🌟 Key Features

### 📋 Operations & Scheduling
- **🔍 Smart Slot Finder**: Dynamic 45, 60, 90, and 120-minute cycle duration finder with instant conflict detection.
- **⚡ Live Machine Cycle HUD**: Real-time washing progress countdown with check-in verification.
- **🔄 Auto-Refreshing Slot Grid**: Real-time live status updates (every 20s) so students always see true machine availability.
- **⏳ Automated Cancellation Flow**: 10-minute grace period enforcement after slot start time — automatic release of unattended washers to prevent hoarding.

### 🛡️ Administration & Policies
- **🚨 Facility Emergency Master Switch**: Instant water supply lockout during plumbing emergencies.
- **👥 Dynamic Gender Timings**: Configurable priority slot windows (Girls' hours, Boys' hours, Open to All).
- **📢 Digital Campus Noticeboard**: Warden announcement dispatch system.
- **🛠️ Fleet & Machine Management**: Add washers, inspect capacity notes, and toggle operational status.

### 🎫 Issue & Complaint Ticketing (New)
- **Student Ticket Submission**: Report washer malfunctions, water pressure drops, detergent spills, or cleanliness concerns with machine tagging.
- **Admin Maintenance Dashboard**: Wardens can track issues across `OPEN`, `IN_PROGRESS`, `RESOLVED`, and `DISMISSED` statuses, post technician updates, and log resolution remarks.

### ⚡ Quick-Commerce & Mobile (New)
- **⚡ Instant Quick-Commerce**: Direct 10-minute delivery links to Blinkit, Zepto, Swiggy Instamart, and Amazon for detergents, pods, and laundry bags.
- **📱 Progressive Web App (PWA)**: Installable to home screen on iOS, Android, and Desktop with offline static caching.

---

## 🚀 Deployment on Render

This project includes multi-stage Dockerfiles ready for **Render**.

### 1. Create a PostgreSQL Database on Render
1. Go to your [Render Dashboard](https://dashboard.render.com/).
2. Click **New +** → **PostgreSQL**.
3. Set a name (e.g., `dormlaundry-db`), choose region, and select the **Free** tier.
4. Once provisioned, copy the **Internal Database URL** (e.g., `postgres://user:password@dpg-...:5432/dormlaundry_db`).

### 2. Deploy Web Service
1. Click **New +** → **Web Service**.
2. Connect your GitHub repository.
3. Choose **Docker** as the Runtime environment.
4. Set **Root Directory** to `DormLaundry` (or leave blank if deploying root Dockerfile).
5. In **Environment Variables**, add:
   - `DATABASE_URL`: Your Render Internal Database URL (starts with `postgres://...`)
   - `ALLOWED_DOMAIN`: Your institutional domain (e.g. `pccoepune.org`)
   - `MAIL_API_KEY`: *(Optional)* Your Resend API key (`re_...`) for real OTP emails
   - `SENDER_EMAIL`: *(Optional)* `onboarding@resend.dev`
6. Click **Deploy Web Service**!

---

## 💻 Local Development

### Prerequisites
- JDK 21 or 25
- PostgreSQL running locally on port 5432 (`dormlaundry_db`)

### Run Application
```bash
cd DormLaundry
./mvnw spring-boot:run
```
Open [http://localhost:8080](http://localhost:8080) in your browser.
