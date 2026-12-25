# CloudOps Manager

A cloud infrastructure management and operations platform built with **Next.js**, **NestJS**, and **PostgreSQL**. It provides a centralized interface for organizing infrastructure resources, monitoring server metrics, managing alerts, and controlling access through role-based permissions.

CloudOps Manager supports local Docker Compose development and an AWS **three-tier** deployment provisioned with Terraform (VPC, public ALB, private Frontend & Backend Auto Scaling Groups, and private RDS PostgreSQL).

## Features

- **Authentication:** JWT-based login and protected application routes.
- **Role-based access control:** Admin, DevOps, and Viewer roles enforced by backend guards.
- **Dashboard:** Overview of infrastructure resources.
- **Projects and environments:** Organize infrastructure by project and environment.
- **Servers and applications:** Manage server inventory and application records.
- **Monitoring:** View CPU, memory, and availability metrics. Metrics are currently simulated for demonstration.
- **Alerts:** Create, edit, resolve, search, filter, and delete alerts according to role permissions.
- **User management:** Admin-only user administration.
- **Settings:** Browser-local interface preferences.

> **Current scope:** Live telemetry collection from real servers is not integrated yet. Monitoring data is simulated. Settings preferences are stored in the browser and do not change backend infrastructure configuration.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| UI | Tailwind CSS 4, Lucide React, Recharts |
| Backend | NestJS 12, TypeScript |
| Database | PostgreSQL 16 |
| ORM | Prisma 6 |
| Authentication | JWT, Passport |
| API documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |
| Cloud | AWS VPC, ALB, EC2 Auto Scaling Groups, RDS PostgreSQL 16, NAT Gateway, Security Groups |
| Infrastructure as Code | Terraform |
| Instance bootstrap | Ubuntu 24.04, EC2 User Data (Docker, swap, NAT wait, health checks) |
| Reverse proxy | Nginx (local prod Compose) / AWS ALB (three-tier deployment) |
| CI | GitHub Actions (Terraform format, validation, and user-data shell syntax checks) |

## Architecture

### Application architecture

```text
Browser
   |
   v
Nginx (AWS deployment, port 80)
   |
   +----> Next.js Frontend
   |
   +----> NestJS REST API
                 |
                 v
              Prisma ORM
                 |
                 v
             PostgreSQL
```

For local development, the frontend and backend are exposed on ports 3000 and 3001 respectively. PostgreSQL is exposed on host port 5433.

### AWS three-tier architecture

![CloudOps Manager AWS architecture](docs/cloudops-manager-aws-architecture.png)

```text
Internet
   |
   v
Application Load Balancer (Public Subnets, AZ-a & AZ-b, HTTP :80)
   |
   +---- "/" ------------------> Frontend ASG (Private Subnets, Next.js :3000)
   |
   +---- "/api/*", "/docs*" ---> Backend ASG  (Private Subnets, NestJS  :3001)
                                       |
                                       v
                                 RDS PostgreSQL 16 (Isolated Subnets, :5432)
```

Terraform provisions the VPC, public/private/isolated subnets across 2 availability zones, NAT Gateway, Application Load Balancer, Frontend & Backend Launch Templates and Auto Scaling Groups (`min: 1, max: 2`, CPU target tracking), layered security groups, and an encrypted private RDS PostgreSQL 16 instance. See [terraform/README.md](terraform/README.md) for the full deployment, troubleshooting, and teardown guide.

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

Permissions are enforced by backend guards; frontend visibility is not the security boundary.

## Repository structure

```text
cloudops-manager/
├── backend/
│   ├── prisma/                 # Prisma schema, migrations, and seed
│   └── src/                    # NestJS modules and API
├── frontend/
│   └── src/
│       ├── app/                # Next.js routes and pages
│       ├── components/         # Shared UI components
│       └── lib/                # API utilities
├── nginx/
│   └── default.conf            # Nginx reverse proxy
├── terraform/
│   ├── versions.tf             # Terraform and AWS provider versions
│   ├── providers.tf            # AWS provider configuration
│   ├── variables.tf            # Deployment inputs and validations
│   ├── terraform.tfvars.example # Sample variables file (never commit real .tfvars)
│   ├── networking.tf           # VPC, IGW, NAT Gateway, 8 subnets, route tables
│   ├── security.tf             # Layered ALB / Frontend / Backend / RDS security groups
│   ├── load-balancer.tf        # Public ALB, target groups, path routing
│   ├── frontend.tf             # Frontend Launch Template, ASG, CPU scaling
│   ├── backend.tf              # Backend Launch Template, ASG, CPU scaling
│   ├── database.tf             # Private encrypted RDS PostgreSQL 16
│   ├── output.tf               # URLs, DNS, RDS endpoint, and ASG outputs
│   ├── README.md               # Three-tier AWS deployment guide
│   └── user-data/
│       ├── frontend.sh         # Next.js bootstrap script
│       └── backend.sh          # NestJS + Prisma RDS bootstrap script
├── .github/workflows/
│   ├── terraform.yml           # Terraform validation
│   └── purge-terraform-state-history.yml
├── docker-compose.yml          # Local development
├── docker-compose.prod.yml     # AWS production stack
└── README.md
```

# Getting started

## Requirements

**Local development**
- Git
- Docker Desktop (or Docker Engine) with the Docker Compose plugin

**AWS deployment**
- An active AWS Academy Learner Lab session (or an AWS account with equivalent permissions)
- AWS CLI v2 and Terraform 1.10 or newer
- An existing EC2 SSH key pair in the deployment region
- Permission to create S3 buckets, EC2 resources, security groups, and related resources

Node.js, npm, and a separately installed PostgreSQL server are not required to run the application with Docker Compose.

# 1. Local development

### Step 1. Clone the repository

```bash
git clone https://github.com/MedMassous/cloudops-manager.git
cd cloudops-manager
```

### Step 2. Start the application

```bash
docker compose up -d --build
```

The backend container automatically applies Prisma migrations and runs the seed script at startup. The local Compose configuration supplies development-only administrator credentials.

### Step 3. Open the application

| Service | Address |
|---|---|
| Application / frontend | http://localhost:3000 |
| Login | http://localhost:3000/login |
| Backend API | http://localhost:3001/api |
| Swagger documentation | http://localhost:3001/docs |
| PostgreSQL (host) | localhost:5433 |

**Local development administrator**

```text
Email:    admin@cloudops.local
Password: LocalDevAdminPassword-ChangeMe-2026!
```

These credentials are only for local development. Never reuse them in a public or production deployment.

### Useful local Docker commands

```bash
docker compose ps
docker compose logs -f
docker compose logs -f backend
docker compose logs -f frontend
docker compose down
```

To rebuild after changing source code:

```bash
docker compose up -d --build
```

To reset the local database completely, you can remove the local database volume:

```bash
docker compose down -v
docker compose up -d --build
```

**Warning:** `docker compose down -v` deletes the PostgreSQL data volume. Do not use it if you need to keep your data.

# 2. AWS deployment with Terraform (three-tier architecture)

The AWS deployment provisions a multi-AZ three-tier architecture: a public **Application Load Balancer**, private **Frontend** and **Backend Auto Scaling Groups**, a **NAT Gateway**, and an encrypted private **RDS PostgreSQL 16** database.

See [terraform/README.md](terraform/README.md) for the complete architecture diagram, troubleshooting guide, and teardown instructions.

## Step 1. Install the required tools

Install [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and [Terraform](https://developer.hashicorp.com/terraform/install):

```bash
aws --version
terraform version
```

## Step 2. Connect your AWS Academy account

1. Start your AWS Academy Learner Lab.
2. Open **AWS Details → Show → AWS CLI**.
3. Copy the temporary credentials block and paste it into your terminal.
4. Set the region and verify identity:

```bash
export AWS_DEFAULT_REGION="us-east-1"
aws sts get-caller-identity
```

## Step 3. Configure variables and deploy

```bash
cp terraform/terraform.tfvars.example terraform/terraform.tfvars
# Edit terraform/terraform.tfvars with strong db_password, jwt_secret (>= 32 chars), and admin_password (>= 24 chars)

terraform -chdir=terraform init
terraform -chdir=terraform validate
terraform -chdir=terraform plan
terraform -chdir=terraform apply
```

## Step 4. Verify the deployment

Allow ~5–8 minutes on first boot while RDS initializes and both EC2 tiers build their Docker images:

```bash
terraform -chdir=terraform output
curl "$(terraform -chdir=terraform output -raw api_health_url)"
```

Expected health response:

```json
{
  "status": "ok",
  "service": "cloudops-manager-api"
}
```

Open the URLs from `terraform output`:
- **Frontend:** `application_url`
- **API health:** `api_health_url`
- **Swagger docs:** `swagger_url`

To inspect instance logs without SSH, connect via **AWS Systems Manager → Session Manager** (enabled by `LabInstanceProfile`) and check `/var/log/user-data.log` and `docker logs cloudops-backend` / `cloudops-frontend`.

To tear down the stack when finished:

```bash
terraform -chdir=terraform destroy
```

# 3. Terraform state and Git history security

- Terraform state files and `.tfvars` files are excluded by `.gitignore` and `terraform/.gitignore`.
- Never commit `terraform.tfvars`, `*.tfstate`, or temporary AWS credentials.

The Terraform state files that were previously committed have been deleted from the current branch. To remove them from older commits as well, a manual workflow is available:

1. Open **GitHub → Actions → Purge Terraform state from Git history**.
2. Select **Run workflow**.
3. Enter `PURGE` as the confirmation value.
4. Start the workflow and verify that it completes successfully.

This operation rewrites Git history for all branches and tags. Coordinate with collaborators first. After a successful rewrite, re-clone the repository or reset all local references to the new history. GitHub branch protection or repository rules may block the force-push. Forks, old clones, caches, or other copies may still contain the old objects.

# 4. Production security and limitations

- SSH access is restricted to the CIDR configured in `allowed_ssh_cidr`.
- Only HTTP port 80 is open to public application traffic. HTTPS/TLS is not configured yet.
- PostgreSQL and the backend are not directly exposed by the EC2 security group.
- The EC2 root EBS volume is encrypted and configured to be deleted when the instance is terminated.
- The application currently uses a Docker named volume for PostgreSQL data on the EC2 instance.
- No automated database backup or restore process is configured in this project yet.
- Monitoring metrics are simulated; live server telemetry collection is not integrated.
- The initial administrator password is randomly generated at first boot and stored in the instance's `.env` file.

**Data-loss warning:** Destroying or replacing the EC2 instance can delete its root EBS volume and the PostgreSQL Docker volume stored on it. Back up the database before destroying or replacing the instance if the data matters.

Before using this deployment for real users, configure HTTPS, a tested database backup and restore process, appropriate AWS IAM permissions, operating-system patching, and operational monitoring.

# 5. API documentation

Swagger is available at:

- Local: http://localhost:3001/docs
- AWS: http://YOUR_EC2_PUBLIC_IP/docs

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

Consult Swagger for endpoint parameters, request schemas, and response details. Protected endpoints require a valid JWT.

# 6. Useful Docker commands

**Local development** (run from the repository root):

| Task | Command |
|---|---|
| Start containers | `docker compose up -d` |
| Build and start | `docker compose up -d --build` |
| Check status | `docker compose ps` |
| Follow logs | `docker compose logs -f` |
| Backend logs | `docker compose logs -f backend` |
| Frontend logs | `docker compose logs -f frontend` |
| Stop containers | `docker compose down` |

**AWS production** (run from `/home/ubuntu/cloudops-manager` on EC2):

```bash
sudo docker compose --env-file .env -f docker-compose.prod.yml ps
sudo docker compose --env-file .env -f docker-compose.prod.yml logs -f
sudo docker compose --env-file .env -f docker-compose.prod.yml up -d --build
```

Avoid `down -v` unless you intentionally want to delete the database volume.

# 7. Development workflow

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

Open a Pull Request on GitHub when the feature is ready for review. When Terraform files change, GitHub Actions automatically formats the Terraform configuration, commits formatting corrections to `main` when needed, then checks formatting, initializes and validates both Terraform configurations, and checks the EC2 User Data and bootstrap shell scripts. The workflow does not deploy AWS resources.

# 8. Project documentation

Project diagrams and specifications are maintained in the [docs directory](docs/).

| Document | Description |
|---|---|
| [AWS architecture](docs/cloudops-manager-aws-architecture.png) | AWS deployment architecture |
| [Class diagram](docs/CLASS%20DG.png) | Main application classes and relationships |
| [Use case diagram](docs/use%20case.png) | Application actors and use cases |
| [Requirements](docs/requirements.md) | Functional and technical requirements |
| [Terraform deployment guide](terraform/README.md) | S3 state bucket bootstrap and EC2 deployment instructions |

---

**CloudOps Manager** — Cloud Infrastructure Management Project.
