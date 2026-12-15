# CloudOps Manager

A cloud infrastructure management and operations platform built with **Next.js**, **NestJS**, and **PostgreSQL**. It provides a centralized interface for organizing infrastructure resources, monitoring server metrics, managing alerts, and controlling user access through role-based permissions.

## Overview

CloudOps Manager is an engineering project focused on practical cloud and infrastructure operations. The application uses Docker Compose for containerization and a REST API to connect the frontend to a PostgreSQL database.

The project supports two deployment methods:

- **Local deployment:** Run the application using Docker Compose.
- **AWS deployment:** Provision an EC2 instance with Terraform and automatically install, configure, and deploy the application using EC2 User Data.

## Main features

- **Authentication:** JWT-based login and protected application routes.
- **Role-based access control:** Admin, DevOps, and Viewer roles, enforced by the backend.
- **Dashboard:** Central overview of infrastructure resources.
- **Projects and environments:** Organize infrastructure by project and environment.
- **Servers:** Manage server inventory and configuration details.
- **Applications:** Track applications deployed in environments and on servers.
- **Monitoring:** View CPU, memory, and availability metrics. Sample metrics can be generated for demonstration.
- **Alerts:** Create, edit, resolve, search, filter, and delete infrastructure alerts according to role permissions.
- **User management:** Admin-only user administration, including role and account status management.
- **Settings:** Save local interface preferences in the browser.

> **Current scope:** Monitoring data is simulated for demonstration; live infrastructure telemetry collection is not yet integrated. Settings preferences are browser-local and do not change backend configuration.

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
| Cloud infrastructure | AWS EC2, VPC, Security Groups, EBS |
| Infrastructure as Code | Terraform |
| Server initialization | Ubuntu 24.04, EC2 User Data |
| Reverse proxy | Nginx |

## Architecture

### Application architecture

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
PostgreSQL (:5432)
```

### AWS deployment architecture

The following diagram illustrates the AWS infrastructure provisioned with Terraform and the application deployment automated through EC2 User Data.

![CloudOps Manager AWS Architecture](docs/CloudOps-Manager-AWS-Architecture.png)

[View the full-size AWS architecture diagram](docs/CloudOps-Manager-AWS-Architecture.png).

The frontend communicates with the backend through REST endpoints. Protected requests include the JWT access token. The backend validates authentication and role permissions before accessing application data.

In the AWS deployment, Nginx is the public entry point. The frontend, backend, and database are not directly exposed to the internet.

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
│   ├── prisma/                 # Prisma schema and migrations
│   └── src/                    # NestJS modules and API
├── frontend/
│   └── src/
│       ├── app/                # Next.js routes and pages
│       ├── components/         # Shared UI components
│       └── lib/                # API utilities
├── nginx/
│   └── default.conf            # Nginx reverse proxy configuration
├── terraform/
│   ├── main.tf                 # EC2 instance
│   ├── providers.tf            # AWS provider
│   ├── variables.tf            # Infrastructure variables
│   ├── security.tf             # Security group rules
│   ├── outputs.tf              # Terraform outputs
│   └── user-data.sh            # EC2 first-boot deployment script
├── docker-compose.yml          # Local development
├── docker-compose.prod.yml     # Production deployment
└── README.md
```

# Getting started

## Requirements

For local deployment:

- Git
- Docker Desktop with Docker Compose

For AWS deployment:

- An AWS account with permission to create EC2 instances and related resources.
- AWS CLI installed and configured.
- Terraform installed.
- An existing EC2 SSH key pair.
- Access to the GitHub repository.

Node.js, npm, and a separate PostgreSQL installation are not required when running the application with Docker Compose.

# 1. Local development deployment

### Step 1. Clone the repository

```bash
git clone https://github.com/MedMassous/cloudops-manager.git
cd cloudops-manager
```

### Step 2. Start the application

Run from the repository root:

```bash
docker compose up -d --build
```

### Step 3. Initialize the database

On a fresh database, run:

```bash
docker compose exec backend npx prisma db seed
```

The seed creates the initial development administrator account.

### Step 4. Open the application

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

These credentials are for local development only. Do not use them in a shared or production environment.

# 2. AWS deployment with Terraform

The AWS deployment uses Terraform to provision the infrastructure and EC2 User Data to automatically deploy the application during the instance's first boot.

No GitHub Actions or CI/CD pipeline is required.

### Deployment workflow

1. Terraform provisions the EC2 instance.
2. Ubuntu 24.04 starts for the first time.
3. EC2 User Data installs Git, Docker, and Docker Compose.
4. The script clones the selected GitHub branch.
5. Random PostgreSQL and JWT secrets are generated.
6. A production `.env` file is created.
7. Docker Compose builds and starts the application.
8. Prisma applies database migrations.
9. Nginx exposes the application through HTTP port 80.
10. A health check verifies the backend.

## Step 1. Install the required tools

Install:

- AWS CLI: https://aws.amazon.com/cli/
- Terraform: https://developer.hashicorp.com/terraform/install

Verify the installations:

```bash
aws --version
terraform --version
```

## Step 2. Configure AWS credentials

Configure your AWS CLI credentials:

```bash
aws configure
```

Provide your:

- AWS Access Key ID
- AWS Secret Access Key
- Default AWS Region
- Default output format

Verify that your AWS account is accessible:

```bash
aws sts get-caller-identity
```

Terraform uses these credentials to communicate with AWS.

## Step 3. Configure Terraform

Move into the Terraform directory:

```bash
cd terraform
```

Review the infrastructure variables in `variables.tf`.

The current configuration includes:

| Variable | Current value |
|---|---|
| AWS region | `us-east-1` |
| Instance type | `t3.medium` |
| EC2 key pair | `vockey` |
| Operating system | Ubuntu 24.04 |
| Root volume | 30 GB gp3 |
| Architecture | x86_64 |

**Important:** The configured VPC, subnet, and EC2 key pair must exist in your AWS account and region. Update the Terraform variables if your environment uses different resources.

Make sure the key pair configured in Terraform is available locally so you can connect to the instance through SSH.

## Step 4. Initialize Terraform

```bash
terraform init
```

This downloads the required Terraform providers.

## Step 5. Validate the configuration

```bash
terraform fmt -recursive
terraform validate
```

## Step 6. Review the infrastructure plan

```bash
terraform plan
```

Review the resources Terraform intends to create before applying.

## Step 7. Create the EC2 instance

```bash
terraform apply
```

Confirm the operation when prompted.

Terraform creates the EC2 instance and executes the User Data script during the first boot.

The initial deployment can take several minutes because Docker images must be downloaded and built.

## Step 8. Retrieve the EC2 connection information

After Terraform finishes:

```bash
terraform output
```

Retrieve the public IP:

```bash
terraform output -raw public_ip
```

Retrieve the SSH command:

```bash
terraform output -raw ssh_command
```

Connect to the instance using the configured private key:

```bash
ssh -i /path/to/your-private-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

## Step 9. Verify the automatic deployment

Check the cloud-init status:

```bash
sudo cloud-init status --wait
```

Check running containers:

```bash
sudo docker ps
```

The following services should be running:

- Nginx
- Frontend
- Backend
- PostgreSQL

Check the backend health endpoint:

```bash
curl http://localhost/api/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "cloudops-manager-api"
}
```

If deployment fails, inspect the User Data log:

```bash
sudo tail -n 100 /var/log/user-data.log
```

You can also inspect cloud-init logs:

```bash
sudo tail -n 100 /var/log/cloud-init-output.log
```

## Step 10. Access the application

Open the following address in your browser:

```text
http://YOUR_EC2_PUBLIC_IP
```

The login page should appear.

Nginx listens on port 80 and forwards requests to the frontend and backend services.

## Step 11. Prepare the first administrator account

The production deployment automatically applies Prisma database migrations, but it does not automatically seed the development administrator account.

If you need to initialize an administrator using the existing seed script, connect to EC2 and run:

```bash
cd /home/ubuntu/cloudops-manager

sudo docker compose --env-file .env \
  -f docker-compose.prod.yml \
  exec backend npx prisma db seed
```

The current development seed credentials are:

```text
Email:    admin@cloudops.local
Password: Admin123!
```

**Security:** Do not leave the development administrator credentials in use on a publicly accessible deployment. Configure a secure initial administrator credential before using the application with real users. Do not distribute the development credentials.

After initializing the administrator, log in and use the Users page to create the required DevOps and Viewer accounts.

# 3. Production configuration and security

The AWS User Data script generates a production `.env` file automatically.

The file contains:

```env
POSTGRES_DB=cloudops_manager
POSTGRES_USER=cloudops
POSTGRES_PASSWORD=<generated-random-password>
JWT_SECRET=<generated-random-secret>
JWT_EXPIRES_IN=8h
FRONTEND_URL=http://<EC2_PUBLIC_IP>
```

The `.env` file is created on the EC2 instance and should not be committed to GitHub.

### Important security considerations

- Use strong, unique database credentials and JWT secrets.
- Never commit `.env` files, passwords, tokens, or private keys.
- Restrict SSH access (port 22) to trusted IP addresses.
- Configure HTTPS using a domain name and SSL certificate before handling real user traffic.
- Keep the database and backend ports private.
- Back up PostgreSQL data regularly.
- Keep the EC2 operating system and Docker images updated.
- Avoid exposing development credentials or Swagger endpoints publicly unless required.

**Current AWS configuration:** HTTP port 80 and SSH port 22 are enabled through the security group. HTTPS port 443 is allowed at the security group level, but an SSL certificate and HTTPS Nginx configuration must still be configured separately.

# 4. Updating the AWS deployment

The EC2 User Data script runs during the initial instance boot. It does not continuously monitor GitHub or automatically deploy new commits.

To deploy a newer version manually:

Connect to EC2:

```bash
ssh -i /path/to/your-private-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

Move into the application directory:

```bash
cd /home/ubuntu/cloudops-manager
```

Pull the latest changes from the deployed branch:

```bash
sudo git pull origin feat/aws-deployment
```

Rebuild and restart the application:

```bash
sudo docker compose --env-file .env \
  -f docker-compose.prod.yml \
  up -d --build
```

Check the containers:

```bash
sudo docker ps
```

Check the backend health endpoint:

```bash
curl http://localhost/api/health
```

The existing `.env` file and PostgreSQL Docker volume are retained during this update.

> **Important:** Do not run `docker compose down -v` during a normal update. The `-v` option removes named volumes and can permanently delete the database data.

# 5. Useful Docker commands

Run these commands from the repository root for local development.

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

For AWS production deployment, use the `docker-compose.prod.yml` file and include the `--env-file .env` option.

**Database warning:** Do not use `docker compose down -v` unless you intentionally want to delete the PostgreSQL data volume.

# 6. Backend API

The REST API is documented with Swagger.

Local development:

http://localhost:3001/docs

AWS deployment:

```text
http://YOUR_EC2_PUBLIC_IP/docs
```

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

# 7. FAQ

### 1. What is CloudOps Manager?

CloudOps Manager is a web application for managing cloud infrastructure resources. It brings projects, environments, servers, applications, monitoring metrics, alerts, and user access together in one interface.

### 2. Do I need to install Node.js or PostgreSQL?

No. For the Docker Compose setup, you only need Git and Docker Desktop with Docker Compose. The frontend, backend, and database run in containers.

### 3. How do I start the application locally?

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

Open Swagger at:

- Local: `http://localhost:3001/docs`
- AWS: `http://YOUR_EC2_PUBLIC_IP/docs`

Most protected endpoints require a valid JWT access token.

### 9. Which ports does the application use?

| Service | Local development | AWS deployment |
|---|---:|---:|
| Nginx | Not used in the standard local setup | 80 |
| Frontend | 3000 | Internal 3000 |
| Backend API | 3001 | Internal 3001 |
| PostgreSQL | Host 5433 | Internal 5432 |
| SSH | Not applicable | 22 |

The AWS security group does not expose PostgreSQL or the backend directly to the public internet.

### 10. Does pushing to GitHub automatically update the AWS application?

No. EC2 User Data runs at first boot. To deploy new commits, connect to EC2, pull the latest code, and rebuild the Docker Compose services using the update procedure above.

### 11. Does destroying the EC2 instance delete the database?

The current configuration uses a Docker named volume stored on the EC2 instance's root EBS volume. The root volume is configured for deletion when the instance is terminated.

Therefore, destroying or replacing the EC2 instance can delete the database data. Back up the database before destroying the instance if the data matters.

### 12. Is the application production-ready?

The application has a working AWS EC2 deployment with Docker Compose, PostgreSQL, Nginx, automatic first-boot provisioning, and backend health checks.

However, additional production hardening is still recommended:

- HTTPS and SSL certificate configuration.
- Restricted SSH access or AWS Systems Manager Session Manager.
- Secure initial administrator credentials.
- Automated database backups and recovery testing.
- Monitoring and operational alerting.
- A planned update and rollback procedure.

# 8. Development workflow

The intended Git workflow is:

**Feature branch → Commit → Push → Pull Request → Merge**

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

# 9. Project documentation

Project diagrams and specifications are maintained in the [docs directory](docs/).

| Document | Description |
|---|---|
| [AWS architecture](docs/CloudOps-Manager-AWS-Architecture.png) | AWS deployment architecture, including the EC2 host and application services. |
| [Class diagram](docs/CLASS%20DG.png) | Main application classes and their relationships. |
| [Use case diagram](docs/use%20case.png) | Application actors and supported use cases. |
| [Requirements](docs/requirements.md) | Functional and technical project requirements. |

---

**CloudOps Manager** — Cloud Infrastructure Management Project.
