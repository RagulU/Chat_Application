# NovaHomo Enterprise Chat Backend

A high-performance enterprise chat and access management backend built with **Java 17**, **Spring Boot 3.3**, and **PostgreSQL**.

---

## 🌟 Features & Business Logic

- **Role-Based Access Control (RBAC)**:
  - Strict access levels: `ADMIN`, `EMPLOYEE`, `INTERN`, `MODERATOR`.
  - **No Public Registration**: Accounts are exclusively provisioned by the Administrator (`Nova Hamo Tech`).
  - Strict Login Page requirement with BCrypt-hashed corporate credentials and JWT bearer tokens.
- **Admin Management Operations**:
  - Provision Interns and Employees with customized departmental titles and shift hours.
  - Role promotion engine (e.g. promoting an `INTERN` to full-time `EMPLOYEE`).
  - Account suspension/activation and member removal.
  - Full audit logging of all administrative and membership events.
- **Interactive Channels & Direct Helpdesk**:
  - Dedicated **Admin Direct Helpdesk** channel (`chat-with-admin`) allowing users to chat directly with Admin.
  - **Public Groups**: Open for all workspace members to join.
  - **Private Groups**: Restricted channels created by Admin; users must submit access requests or be allowed by Admin.
  - **Direct Messages (1-on-1)**: Instant channels created between two users.
- **High-Capacity File Sharing & Emojis**:
  - Supports large file attachments **up to 1 GB (1024 MB)** per upload (images, documents, archives, videos, code).
  - Emoji reaction system with real-time counters per message.
  - Message pinning and reply-to thread references.
- **Profile Picture Customization**:
  - All users (Admin, Employees, Interns) can update their profile picture via local image upload or external image URL.
- **Real-Time Communication**:
  - Powered by Spring WebSocket + STOMP protocol for real-time broadcasts on group channels, reaction updates, and admin request alerts.

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Language | Java 17 (or Java 21) |
| Framework | Spring Boot 3.3.0 |
| Database | PostgreSQL 16 |
| Persistence | Spring Data JPA / Hibernate |
| Security | Spring Security 6 + JJWT (HMAC SHA-256) |
| Real-time | Spring WebSocket + STOMP Broker |
| File Handling | Spring Multipart (up to 1024 MB streaming) |
| Containerization | Docker & Docker Compose |

---

## 📂 Project Structure

```text
chat_backend/
├── pom.xml                               # Maven project configuration
├── Dockerfile                            # Multi-stage production container
├── docker-compose.yml                    # PostgreSQL + Spring Boot orchestration
├── schema.sql                            # Native PostgreSQL DDL schema
├── data.sql                              # Seed data with default users and channels
├── README.md                             # Documentation
└── src/
    └── main/
        ├── java/com/novahomo/chat/
        │   ├── ChatApplication.java
        │   ├── config/
        │   │   ├── SecurityConfig.java          # JWT & RBAC endpoint filters
        │   │   ├── JwtAuthenticationFilter.java # Bearer token verification
        │   │   ├── JwtTokenProvider.java        # Token generation & claims
        │   │   ├── WebSocketConfig.java         # STOMP /ws configuration
        │   │   └── GlobalExceptionHandler.java  # Unified API error handling
        │   ├── controller/
        │   │   ├── AuthController.java          # Login and session validation
        │   │   ├── UserController.java          # User provisioning, promotion, avatar
        │   │   ├── GroupController.java         # Channel creation, join/leave, direct msg
        │   │   ├── MessageController.java       # Message dispatch, reactions, pins
        │   │   ├── FileController.java          # 1GB file upload & download
        │   │   ├── AccessRequestController.java # Private group access requests
        │   │   └── AuditLogController.java      # Audit trail & overview metrics
        │   ├── model/                           # JPA Entities (User, Group, Message, etc.)
        │   ├── repository/                      # Spring Data JPA Repositories
        │   ├── service/                         # Business logic services & Auto-seeder
        │   └── dto/                             # Requests & Responses matching React models
        └── resources/
            └── application.yml                  # Database, JWT, multipart, & CORS configs
```

---

## 🚀 Quick Start with Docker (Recommended)

Start both PostgreSQL and the Spring Boot backend with a single command:

```bash
cd "c:\Users\Mohan\Desktop\Anti gravity\chat_backend"
docker compose up --build -d
```

- **Backend API**: `http://localhost:8080/api`
- **WebSocket Endpoint**: `ws://localhost:8080/ws`
- **PostgreSQL**: `localhost:5432` (Database: `chat_db`, User: `postgres`, Password: `postgres`)

To stop the containers:
```bash
docker compose down
```

---

## 💻 Native Setup (Without Docker)

### 1. Prerequisites
- **JDK 17+**: Ensure Java 17 or higher is installed (`java -version`).
- **PostgreSQL 14+**: Running locally on port `5432`.
- **Maven 3.8+**: Installed (`mvn -version`).

### 2. Configure PostgreSQL Database
Open PostgreSQL terminal (`psql`) or pgAdmin and run:
```sql
CREATE DATABASE chat_db;
```

### 3. Run the Backend
```bash
cd "c:\Users\Mohan\Desktop\Anti gravity\chat_backend"

# Run via Maven
mvn spring-boot:run
```

*Note: On initial startup, `DataInitializer.java` detects an empty database and automatically provisions default users, channels, and helpdesk records!*

---

## 🔑 Default Seed Credentials

| Name | Role | Username | Password | Email |
|---|---|---|---|---|
| **Nova Hamo Tech** | `ADMIN` | `admin` | `admin123` | `admin@company.com` |
| **Marcus Sterling** | `EMPLOYEE` | `marcus` | `password123` | `marcus.s@company.com` |
| **Elena Rostova** | `EMPLOYEE` | `elena` | `password123` | `elena.r@company.com` |
| **Alex Rivera** | `INTERN` | `alex` | `password123` | `alex.rivera@company.com` |
| **Maya Patel** | `INTERN` | `maya` | `password123` | `maya.patel@company.com` |

---

## 📡 REST API Reference

### 1. Authentication (`/api/auth`)
*Registration is intentionally disabled. Accounts must be provisioned by Admin.*

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/login` | Login with username/email & password | Public |
| `GET` | `/api/auth/me` | Fetch active profile | Authenticated |
| `POST` | `/api/auth/logout` | Terminate session | Authenticated |

#### Sample Login Request:
```json
POST /api/auth/login
{
  "identifier": "admin",
  "password": "admin123"
}
```

---

### 2. User & Member Administration (`/api/users`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/users` | List all team members | Authenticated |
| `GET` | `/api/users/{id}` | Get user details | Authenticated |
| `POST` | `/api/users` | Provision Intern or Employee account | **Admin Only** |
| `PUT` | `/api/users/{id}` | Update profile details | Admin or Self |
| `PATCH` | `/api/users/{id}/role` | Promote role (e.g. `intern` $\rightarrow$ `employee`) | **Admin Only** |
| `PATCH` | `/api/users/{id}/status` | Update status (`active` / `suspended`) | **Admin Only** |
| `POST` | `/api/users/{id}/avatar` | Change profile picture (file upload or URL) | Admin or Self |
| `DELETE` | `/api/users/{id}` | Remove user | **Admin Only** |
| `GET` | `/api/users/{id}/login-records`| Fetch shift attendance history | Authenticated |

#### Sample User Provisioning Request (Admin Only):
```json
POST /api/users
Authorization: Bearer <ADMIN_JWT>
{
  "name": "Jordan Lee",
  "username": "jordan",
  "email": "jordan.l@company.com",
  "password": "InitialPassword123",
  "department": "Engineering",
  "role": "intern",
  "title": "Backend Engineering Intern",
  "shiftHours": "10:00 AM - 04:30 PM"
}
```

#### Sample Role Promotion Request (Admin Only):
```json
PATCH /api/users/user-alex/role
Authorization: Bearer <ADMIN_JWT>
{
  "role": "employee",
  "title": "Full-Time Frontend Engineer",
  "department": "Engineering"
}
```

---

### 3. Channel & Group Management (`/api/groups`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/groups` | List visible public/private/direct channels | Authenticated |
| `GET` | `/api/groups/{id}` | Get channel details | Authenticated |
| `POST` | `/api/groups` | Create Public or Private channel | **Admin Only** |
| `DELETE` | `/api/groups/{id}` | Delete channel | **Admin Only** |
| `POST` | `/api/groups/{id}/join` | Join public channel | Authenticated |
| `POST` | `/api/groups/{id}/leave` | Leave channel | Authenticated |
| `POST` | `/api/groups/{id}/members` | Permit user into private channel | **Admin Only** |
| `DELETE` | `/api/groups/{id}/members/{userId}` | Remove user from channel | **Admin Only** |
| `POST` | `/api/groups/direct` | Start or get 1-on-1 direct channel | Authenticated |

---

### 4. Messaging & File Attachments (`/api/messages` & `/api/files`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/groups/{groupId}/messages` | Get message history | Permitted Members |
| `POST` | `/api/groups/{groupId}/messages` | Post message with up to 1GB attachments | Permitted Members |
| `POST` | `/api/messages/{id}/reactions` | Toggle emoji reaction | Permitted Members |
| `PATCH` | `/api/messages/{id}/pin` | Pin/unpin message | Permitted Members |
| `DELETE` | `/api/messages/{id}` | Delete message | Admin or Author |
| `POST` | `/api/files/upload` | Upload file attachment (**up to 1GB**) | Authenticated |
| `GET` | `/api/files/{filename}` | Stream / download file | Public / Authenticated |

---

### 5. Access Requests & Governance (`/api/requests` & `/api/audit`)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/requests` | List access requests | **Admin Only** |
| `POST` | `/api/requests` | Submit request for private channel | Authenticated |
| `PATCH` | `/api/requests/{id}` | Approve or reject request (auto-enrolls user) | **Admin Only** |
| `GET` | `/api/audit` | View full audit log | **Admin Only** |
| `GET` | `/api/analytics/overview` | Organization metrics | **Admin Only** |

---

## ⚡ WebSocket / STOMP Real-Time Guide

Connect to `ws://localhost:8080/ws` using SockJS / STOMP:

### Subscribing to Channels:
- `/topic/group.{groupId}`: Receive live messages, reactions, and pin updates for a group.
- `/topic/groups`: Receive notifications of newly created channels.
- `/topic/admin.requests`: Receive real-time access requests submitted to Admin.

---

## 🔗 Connecting the React Frontend

In the React Vite app (`chat_application`):
1. Create or update `.env` in the React frontend:
   ```env
   VITE_API_URL=http://localhost:8080/api
   VITE_WS_URL=http://localhost:8080/ws
   ```
2. The REST endpoints, DTOs, and role names (`admin`, `employee`, `intern`) match the frontend data models.
