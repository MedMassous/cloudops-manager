# CloudOps Manager

A cloud infrastructure management and operations platform built with **Next.js**, **NestJS**, and **PostgreSQL**. It provides a centralized interface for organizing infrastructure resources, monitoring server metrics, managing alerts, and controlling user access through role-based permissions.

## Overview

CloudOps Manager is an engineering project focused on practical cloud and infrastructure operations. The application is containerized with Docker Compose and uses a REST API to connect the frontend to a PostgreSQL database.

### Main features

- **Authentication:** JWT-based login and protected application routes.
- **Role-based access control:** Admin, DevOps, and Viewer roles, enforced by the backend.
- **Dashboard:** Central overview of infrastructure resources.
- **Projects and environments:** Organize infrastructure by project and environment.
- **Servers:** Manage server inventory and configuration details.
- **Applications:** Track applications deployed in environments and on servers.
- **Monitoring:** View CPU, memory, and availability metrics. Sample metrics can be generated for development and demonstration.
- **Alerts:** Create, edit, resolve, search, filter, and delete infrastructure alerts according to role permissions.
- **User management:** Admin-only user administration, including role and account status management.
- **Settings:** Save local interface preferences in the browser.

> **Current scope:** Monitoring data is simulated for demonstration; live infrastructure telemetry collection is not yet integrated. Settings preferences are currently browser-local and do not change backend configuration. AWS deployment is a future objective.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| UI | Tailwind CSS 4, Lucide React, Recharts |
| Backend | NestJS 12, TypeScript |
| Database | PostgreSQL 16 |
| ORM | Prisma 6 |
| Authentication | JWT, Passport |
| Validation | class-validator, class-transformer |
| API documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |

## Architecture

```text
Browser
   |
   v
Next.js Frontend (:3000)
   |
   | REST API + JWT
   v
NestJS Backend (:3001)
   |
   | Prisma ORM
   v
PostgreSQL (:5433 on host)
```

The frontend communicates with the backend through REST endpoints. Protected requests include the JWT access token. The backend validates authentication and role permissions before accessing application data.

## Role permissions

| Feature / Action | Admin | DevOps | Viewer |
|---|:---:|:---:|:---:|
| View projects, environments, servers, applications | Yes | Yes | Yes |
| Create and update infrastructure resources | Yes | Yes | No |
| Delete projects, servers, and applications | Yes | No | No |
| View monitoring metrics | Yes | Yes | Yes |
| Generate sample monitoring metrics | Yes | Yes | No |
| View alerts | Yes | Yes | Yes |
| Create, edit, and resolve alerts | Yes | Yes | No |
| Delete alerts | Yes | No | No |
| Manage users | Yes | No | No |

Permissions are enforced by backend guards; hiding an action in the frontend is not the security boundary.

## Project structure

```text
cloudops-manager/
├── backend/
│   ├── prisma/                 # Prisma schema, migrations, seed
│   └── src/                    # NestJS modules and API
├── frontend/
│   └── src/
│       ├── app/                # Next.js routes and pages
│       ├── components/         # Shared UI components
│       └── lib/                # API utilities
├── docs/                       # Project documentation and diagrams
├── docker-compose.yml
└── README.md
```

## Getting started

### Requirements

- Git
- Docker Desktop with Docker Compose

Node.js, npm, and a separate PostgreSQL installation are not required when running the application with Docker Compose.

### 1. Clone the repository

```bash
git clone https://github.com/MedMassous/cloudops-manager.git
cd cloudops-manager
```

### 2. Start the application

Run from the repository root:

```bash
docker compose up -d --build
```

### 3. Initialize the database

On a fresh database, run the seed command:

```bash
docker compose exec backend npx prisma db seed
```

The seed creates the initial development administrator account.

### 4. Open the application

| Service | Address |
|---|---|
| Frontend | http://localhost:3000 |
| Login | http://localhost:3000/login |
| Backend API | http://localhost:3001/api |
| Swagger documentation | http://localhost:3001/docs |
| PostgreSQL (host) | localhost:5433 |

**Development login**

```text
Email:    admin@cloudops.local
Password: Admin123!
```

These credentials are for local development only. Change or replace them before any shared or production deployment.

## Useful Docker commands

Run these commands from the repository root.

| Task | Command |
|---|---|
| Start containers | `docker compose up -d` |
| Build and start | `docker compose up -d --build` |
| Check container status | `docker compose ps` |
| Follow all logs | `docker compose logs -f` |
| Backend logs | `docker compose logs -f backend` |
| Frontend logs | `docker compose logs -f frontend` |
| PostgreSQL logs | `docker compose logs -f postgres` |
| Rebuild frontend | `docker compose up -d --build frontend` |
| Rebuild backend | `docker compose up -d --build backend` |
| Stop containers | `docker compose down` |

> **Database warning:** Do not use `docker compose down -v` unless you intentionally want to delete the PostgreSQL data volume.

## Backend API

The REST API is documented with Swagger:

http://localhost:3001/docs

Main API resources:

| Resource | Base endpoint | Description |
|---|---|---|
| Authentication | `/api/auth` | Login and current-user information |
| Users | `/api/users` | User administration |
| Projects | `/api/projects` | Project management |
| Environments | `/api/environments` | Environment management |
| Servers | `/api/servers` | Server inventory |
| Applications | `/api/applications` | Application management |
| Metrics | `/api/metrics` | Monitoring metrics and sample generation |
| Alerts | `/api/alerts` | Alert management |

Most resource endpoints support pagination. Some list endpoints also support filtering or search parameters. Consult Swagger for request schemas, parameters, and response details.

## FAQ

### 1. What is CloudOps Manager?

CloudOps Manager is a web application for managing cloud infrastructure resources. It brings projects, environments, servers, applications, monitoring metrics, alerts, and user access together in one interface.

### 2. Do I need to install Node.js or PostgreSQL?

No. For the Docker Compose setup, you only need Git and Docker Desktop with Docker Compose. The frontend, backend, and database run in containers.

### 3. How do I start the application?

Clone the repository, move into the project directory, and run:

```bash
docker compose up -d --build
```

For a fresh database, initialize the development administrator with the seed command in the Getting Started section.

### 4. What are the default development credentials?

The seeded local development administrator is:

- Email: `admin@cloudops.local`
- Password: `Admin123!`

These credentials are for local development only. Do not use them in a shared or production environment.

### 5. What is the difference between Admin, DevOps, and Viewer?

- **Admin:** Full access, including user management and deleting supported resources.
- **DevOps:** Can view and manage infrastructure resources, create and resolve alerts, and generate sample metrics. Cannot manage users or perform Admin-only deletions.
- **Viewer:** Read-only access to the main infrastructure, monitoring, and alert information.

The backend enforces these permissions.

### 6. Does Monitoring display real server metrics?

Not yet. The current Monitoring page uses simulated sample metrics for demonstration and testing. Live telemetry collection from actual servers is not currently integrated.

### 7. Do Settings change the backend configuration?

No. The current Settings page stores interface preferences in the browser's local storage. These preferences do not enable or disable backend monitoring or alert processing.

### 8. Where can I explore and test the API?

Open the Swagger documentation at [http://localhost:3001/docs](http://localhost:3001/docs). It lists the available endpoints, parameters, request bodies, and response schemas. Most protected endpoints require a valid JWT access token.

### 9. Which ports does the application use?

- Frontend: `3000`
- Backend API: `3001`
- PostgreSQL: `5433` on the host machine

### 10. How do I stop the application?

Run:

```bash
docker compose down
```

This stops and removes the containers but keeps the named database volume. Avoid `docker compose down -v` unless you intentionally want to delete the database data.

### 11. Is the project ready for production?

The current setup is intended for development and demonstration. Before production use, configure strong secrets and database credentials, replace the default administrator credentials, enable HTTPS, and prepare a production deployment. Live monitoring and AWS deployment are not yet implemented.

## Configuration and security

Docker Compose provides development defaults for local use. Before using the application outside a local development environment:

- Set a strong, unique `JWT_SECRET` (at least 32 characters).
- Set secure PostgreSQL credentials.
- Do not commit `.env` files, passwords, tokens, or production secrets.
- Replace the development administrator credentials.
- Configure frontend and backend URLs for the target environment.
- Use HTTPS and an appropriate production deployment configuration.

## Development workflow

The intended Git workflow is feature branch → commit → push → Pull Request → merge into `main`.

```bash
git switch main
git pull origin main
git switch -c feat/your-feature-name

# Make and test your changes

git add .
git commit -m "feat: describe your changes"
git push -u origin feat/your-feature-name
```

Open a Pull Request on GitHub when the feature is ready for review.

## Project documentation

Additional specifications and diagrams are maintained in the [docs directory](docs/).

---

**CloudOps Manager** — Cloud Infrastructure Management Project.
