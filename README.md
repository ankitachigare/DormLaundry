# DormLaundry
Smart Hostel Laundry Scheduling &amp; Operations Management Platform built with Spring Boot, PostgreSQL, and Spring Data JPA — featuring OTP college-domain auth, pessimistic-lock slot booking, gender-based schedules, weekly quotas, water outage controls, notice board, and complaint ticketing.
# DormLaundry

Smart Hostel Laundry Scheduling & Operations Management Platform built with **Spring Boot**, **PostgreSQL**, and **Spring Data JPA**.

---

## Features

- **College Email & OTP Authentication** — Domain-gated registration (`@pccoepune.org` configurable via `ALLOWED_DOMAIN`), 6-digit OTP verification with 10-minute expiry, and Resend email API integration (with console OTP fallback in local dev mode).
- **Machine Inventory & Real-Time Availability** — Add washing machines, view operational machines, query machines available for a given time window, and toggle maintenance/operational status with notes.
- **Slot Booking Engine with Concurrency Control** — Uses `PESSIMISTIC_WRITE` database locking and overlap detection to prevent double-booking race conditions.
- **Gender & Schedule Policy Enforcement** — Admin-configurable gender access windows (`ALL`, `GIRLS_ONLY`, `BOYS_ONLY`) with custom policy messages.
- **Weekly Fair-Usage Quota** — Configurable 7-day booking limit per resident (default: `3`).
- **Global Water Outage Switch** — Admins can suspend new bookings and reschedules during water outages with a custom reason.
- **Automated Booking Lifecycle Scheduler** — Background job running every 60 seconds to:
  1. Auto-cancel no-show bookings if not checked in within 10 minutes of start time.
  2. Transition checked-in `CONFIRMED` bookings to `IN_PROGRESS` at start time.
  3. Auto-complete finished wash cycles past `endTime`.
- **Complaint & Issue Ticketing** — Residents can file machine-specific or general complaints and track status; admins can update status (`RESOLVED`, `DISMISSED`, etc.) and add remarks.
- **Laundry Notice Board** — Admins can post and deactivate facility notices visible to residents.

---

## Tech Stack

- **Java:** 25
- **Framework:** Spring Boot `4.1.2` (`spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-mail`)
- **Database:** PostgreSQL (`org.postgresql:postgresql`)
- **Utilities:** Lombok, Resend Email API (`https://api.resend.com`)
- **Containerization:** Docker (`DormLaundry/Dockerfile`)

---

## Project Structure

```text
DormLaundry/
└── DormLaundry/
    ├── Dockerfile
    ├── pom.xml
    └── src/main/
        ├── java/com/hostel/DormLaundry/
        │   ├── controller/     # REST API endpoints (User, Machine, Booking, Complaint, Notice, Admin)
        │   ├── service/        # Business logic, OTP email dispatch & lifecycle scheduler
        │   ├── repository/     # Spring Data JPA repositories & custom JPQL queries
        │   ├── entity/         # JPA entities & status enums
        │   └── dto/            # Request/response payloads & validation
        └── resources/
            └── application.properties
```

---

## API Overview

| Controller | Base Path | Key Endpoints |
|---|---|---|
| `UserController` | `/api/v1/users` | `POST /register`, `POST /login-otp`, `POST /verify-otp`, `POST /resend-otp`, `GET /` |
| `MachineController` | `/api/v1/machines` | `POST /`, `GET /`, `GET /available`, `PATCH /{machineId}/status` |
| `BookingController` | `/api/v1/bookings` | `POST /`, `POST /{bookingId}/check-in`, `GET /user/{userId}`, `GET /machine/{machineId}`, `PATCH /{bookingId}/cancel`, `PATCH /{bookingId}/reschedule`, `POST /{bookingId}/complete` |
| `ComplaintController` | `/api/v1/complaints` | `POST /`, `GET /my`, `GET /`, `PATCH /{id}/status` |
| `NoticeController` | `/api/v1/notices` | `GET /` |
| `AdminController` | `/api/v1/admin` | `GET /config`, `PUT /config`, `POST /notices`, `DELETE /notices/{noticeId}`, `GET /bookings`, `PATCH /bookings/{bookingId}/force-cancel` |

---

## Configuration & Local Setup

### Prerequisites
- **JDK 25**
- **PostgreSQL** running locally (or a remote PostgreSQL URL)
- **Maven** (or use the included `./mvnw` / `mvnw.cmd` wrapper)

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | HTTP server port |
| `DB_URL` | `jdbc:postgresql://localhost:5432/dormlaundry_db` | PostgreSQL JDBC URL |
| `DB_USERNAME` | `postgres` | Database username |
| `DB_PASSWORD` | `ankita` | Database password |
| `ALLOWED_DOMAIN` | `pccoepune.org` | Allowed college email domain for registration/login |
| `MAIL_API_KEY` | *(empty)* | Resend API key (`re_...`); if unset, OTPs print to console |
| `SENDER_EMAIL` | `onboarding@resend.dev` | Sender email address for Resend |

### Run Locally

```bash
cd DormLaundry
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
cd DormLaundry
.\mvnw.cmd spring-boot:run
```

The API will be available at `http://localhost:8080`.
