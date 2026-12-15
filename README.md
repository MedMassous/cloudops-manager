# CloudOps Manager

A cloud infrastructure management and operations platform built with **Next.js**, **NestJS**, and **PostgreSQL**. It provides a centralized interface for organizing infrastructure resources, monitoring server metrics, managing alerts, and controlling access through role-based permissions.

CloudOps Manager supports local Docker Compose development and an AWS EC2 deployment provisioned with Terraform. The AWS deployment uses EC2 User Data to install Docker, configure secrets, and deploy the application from the repository's `main` branch.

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
| Cloud | AWS EC2, VPC, Security Groups, EBS |
| Infrastructure as Code | Terraform |
| Instance bootstrap | Ubuntu 24.04, EC2 User Data |
| Reverse proxy | Nginx |
| CI | GitHub Actions (Terraform format, validation, and bootstrap shell syntax checks) |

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

### AWS architecture

![CloudOps Manager AWS Architecture](docs/CloudOps-Manager-AWS-Architecture.png)

[View the full-size AWS architecture diagram](docs/CloudOps-Manager-AWS-Architecture.png).

Terraform provisions the EC2 instance and security group. The EC2 User Data script installs Docker, clones this repository's `main` branch, generates application secrets and an initial administrator password, then starts the production Docker Compose stack. Nginx is the public HTTP entry point; PostgreSQL and the application containers are not directly exposed by the EC2 security group.

Terraform state for the application infrastructure is stored in a private, versioned, encrypted S3 bucket with S3 native state locking. A separate bootstrap configuration creates that bucket through the AWS CLI. This avoids an AWS provider S3 bucket read call that the Learner Lab service control policy explicitly denies.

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
│   ├── bootstrap/              # Creates the remote state S3 bucket
│   ├── backend.tf              # S3 backend declaration
│   ├── main.tf                 # EC2 instance
│   ├── providers.tf            # AWS provider and Terraform version
│   ├── variables.tf            # Deployment inputs
│   ├── security.tf             # EC2 security group
│   ├── outputs.tf              # EC2 connection outputs
│   └── user-data.sh            # First-boot installation and deployment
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

# 2. AWS deployment with Terraform

The AWS deployment creates an Ubuntu 24.04 EC2 instance and installs the application automatically on first boot. Terraform provisions the infrastructure; EC2 User Data installs Docker and deploys the repository's `main` branch.

Detailed Terraform instructions are also available in [terraform/README.md](terraform/README.md).

## Step 1. Install and configure AWS CLI

Install the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and [Terraform](https://developer.hashicorp.com/terraform/install).

Check the tools:

```bash
aws --version
terraform version
```

### AWS Academy Learner Lab credentials

For this project, use the temporary credentials supplied by Learner Lab rather than running `aws configure` with long-term credentials.

1. Start your Learner Lab session and wait until it shows **AWS: Details**.
2. Open **AWS Details → Show** under AWS CLI credentials.
3. Copy the values for the access key, secret key, and session token.
4. In your Mac terminal, export them (paste the actual values locally; never commit them):

```bash
export AWS_ACCESS_KEY_ID="PASTE_LEARNER_LAB_ACCESS_KEY"
export AWS_SECRET_ACCESS_KEY="PASTE_LEARNER_LAB_SECRET_KEY"
export AWS_SESSION_TOKEN="PASTE_LEARNER_LAB_SESSION_TOKEN"
export AWS_DEFAULT_REGION="us-east-1"
```

Verify that the active identity is the Learner Lab role:

```bash
aws sts get-caller-identity
aws configure list
```

Learner Lab credentials are temporary. When the lab session expires or restarts, copy and export a fresh set before running Terraform or the bootstrap script again. Do not save these credentials in a repository file or paste them into GitHub.

## Step 2. Create the Terraform state bucket

The application Terraform configuration uses an S3 backend. First, create its bucket using the separate bootstrap configuration.

```bash
cd terraform/bootstrap
```

Create a local `terraform.tfvars` file in `terraform/bootstrap/`:

```hcl
aws_region        = "us-east-1"
state_bucket_name = "med-massous-cloud-ops-test"
```

Use the bucket name you intend to keep (it must be globally unique across AWS). If you already attempted the earlier bootstrap and the bucket was created before the provider returned the Learner Lab Object Lock error, keep the same name: the CLI script detects a bucket already owned by your account and continues configuring it. If this name is unavailable or belongs to another account, choose another globally unique name.

Create and validate the bucket:

```bash
terraform init
terraform fmt -check
terraform validate
terraform plan
terraform apply
terraform output
```

The bootstrap configuration runs `create-state-bucket.sh` through Terraform's `terraform_data` resource. The script uses the AWS CLI to create/configure the bucket (versioning, AES-256 encryption, public-access blocking, bucket ownership controls, and a TLS-only bucket policy). It intentionally avoids the AWS Terraform provider for S3 bucket management because the Learner Lab SCP blocks the provider's `s3:GetBucketObjectLockConfiguration` read. The CLI still uses your active Learner Lab credentials and cannot bypass any other SCP restrictions. If an S3 CLI operation is denied, check the exact denied action; do not repeatedly rerun `apply` without addressing it.

**Important:** The bootstrap configuration has its own local Terraform state because it creates the bucket used by the main configuration. Keep that bootstrap state private and backed up. Do not commit it.

## Step 3. Configure the EC2 deployment inputs

Move into the main Terraform directory:

```bash
cd ..
```

Create `terraform/terraform.tfvars`:

```hcl
aws_region       = "us-east-1"
vpc_id           = "YOUR_VPC_ID"
subnet_id        = "YOUR_SUBNET_ID"
key_name         = "vockey"
instance_type    = "t3.medium"
allowed_ssh_cidr = "YOUR_PUBLIC_IPV4/32"
```

Find your current public IPv4 address with:

```bash
curl -4 https://checkip.amazonaws.com
```

Append `/32` to that address for `allowed_ssh_cidr`. Do not set SSH access to `0.0.0.0/0`. Confirm that the VPC and subnet exist in the same region selected by `aws_region`, that the subnet has a route to an internet gateway, and that the `vockey` key pair exists in that region. The IDs currently present as Terraform defaults are account/region-specific examples; replace them with the VPC and subnet IDs available in your active Learner Lab if they do not exist there.

Review the defaults in `variables.tf` before deploying:

| Variable | Default |
|---|---|
| AWS region | `us-east-1` |
| Instance type | `t3.medium` |
| EC2 key pair | `vockey` |
| VPC | ID currently set in `variables.tf`; verify it in Learner Lab |
| Subnet | ID currently set in `variables.tf`; verify it in Learner Lab |
| SSH source | Must be supplied in `terraform.tfvars` |

The configured VPC and subnet must exist in the selected region, and the EC2 key pair must exist in the same region. Update the defaults if your AWS account uses different resources. Keep `terraform.tfvars` private; it is ignored by Git.

## Step 4. Initialize the S3 backend

Use the exact bucket name and region from `terraform/bootstrap/terraform.tfvars` and the bootstrap output. For the example values above:

```bash
terraform init \
  -backend-config="bucket=med-massous-cloud-ops-test" \
  -backend-config="key=cloudops-manager/terraform.tfstate" \
  -backend-config="region=us-east-1" \
  -backend-config="encrypt=true" \
  -backend-config="use_lockfile=true"
```

The `region` here is the S3 bucket's region. If you chose another bucket name or region, change both values accordingly. Run this command from the `terraform/` directory, not from `terraform/bootstrap/`.

This configures the S3 backend and native S3 lockfile support. Terraform 1.10 or newer is required.

## Step 5. Validate and review the infrastructure

```bash
terraform fmt -check -recursive
terraform validate
terraform plan
```

Review the plan carefully before creating resources.

Before applying, confirm the Learner Lab session is still active and `aws sts get-caller-identity` succeeds. If credentials expired, refresh the three exported credential variables from AWS Details.

## Step 6. Create the EC2 instance

```bash
terraform apply
```

Review and approve the changes when prompted. Terraform creates the EC2 instance and runs the User Data script during the first boot. The first deployment may take several minutes while the operating system installs Docker and the application images are built.

## Step 7. Retrieve the instance details

```bash
terraform output
terraform output -raw public_ip
terraform output -raw ssh_command
```

Connect using the private key that matches the configured EC2 key pair:

```bash
ssh -i /path/to/your-private-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

## Step 8. Verify first-boot deployment

On the EC2 instance:

```bash
sudo cloud-init status --wait
sudo docker ps
curl http://localhost/api/health
```

Expected health response:

```json
{
  "status": "ok",
  "service": "cloudops-manager-api"
}
```

If deployment fails, inspect the User Data and cloud-init logs:

```bash
sudo tail -n 200 /var/log/user-data.log
sudo tail -n 200 /var/log/cloud-init-output.log
cd /home/ubuntu/cloudops-manager
sudo docker compose --env-file .env -f docker-compose.prod.yml ps
sudo docker compose --env-file .env -f docker-compose.prod.yml logs --tail=200
```

## Step 9. Retrieve the initial administrator credentials

During first boot, the User Data script generates a unique random administrator password and stores it in the EC2 instance's `.env` file. The administrator email is:

```text
admin@cloudops.local
```

Retrieve the generated credentials on the EC2 instance:

```bash
sudo grep '^ADMIN_' /home/ubuntu/cloudops-manager/.env
```

Treat the output as a secret. Do not paste it into GitHub, commit it, or share it in logs or screenshots. Use it to sign in, then change the password if the application supports password changes.

The seed script creates the initial administrator only when the account does not already exist. Restarting the backend will not overwrite an existing administrator password.

## Step 10. Access the deployed application

Open the EC2 public IP in a browser:

```text
http://YOUR_EC2_PUBLIC_IP
```

The production Nginx container listens on HTTP port 80 and proxies requests to the frontend and backend. HTTPS is not configured yet.

## Updating an existing EC2 deployment

EC2 User Data runs on first boot; it does not automatically deploy every new GitHub commit. To update the application manually:

```bash
cd /home/ubuntu/cloudops-manager
sudo git pull origin main
sudo docker compose --env-file .env -f docker-compose.prod.yml up -d --build
```

The backend container applies pending Prisma migrations and runs the seed script on startup. Existing administrator passwords are not reset by the seed script.

Check the deployment:

```bash
sudo docker compose --env-file .env -f docker-compose.prod.yml ps
sudo docker compose --env-file .env -f docker-compose.prod.yml logs --tail=100
curl http://localhost/api/health
```

Do not use `docker compose down -v` during a routine update; it deletes the PostgreSQL volume.

# 3. Terraform state and Git history security

- Terraform state files and `.tfvars` files are excluded by `.gitignore`.
- The main infrastructure state is stored in the private S3 backend configured above.
- The S3 bucket has versioning and encryption enabled, public access blocked, and native state locking.
- The bootstrap Terraform state remains local unless you separately configure secure storage for it.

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
| [AWS architecture](docs/CloudOps-Manager-AWS-Architecture.png) | AWS deployment architecture |
| [Class diagram](docs/CLASS%20DG.png) | Main application classes and relationships |
| [Use case diagram](docs/use%20case.png) | Application actors and use cases |
| [Requirements](docs/requirements.md) | Functional and technical requirements |
| [Terraform deployment guide](terraform/README.md) | S3 state bucket bootstrap and EC2 deployment instructions |

---

**CloudOps Manager** — Cloud Infrastructure Management Project.
