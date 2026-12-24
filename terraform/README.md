# AWS Three-Tier Terraform Deployment

This directory provisions **CloudOps Manager** on AWS using a multi-AZ **three-tier architecture** managed entirely with Terraform.

## Architecture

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

Outbound internet for private EC2 tiers (apt, Docker, Git) flows through a NAT Gateway in public_a.
```

## Components

| File | Responsibility |
|---|---|
| `versions.tf` / `providers.tf` | Terraform (`>= 1.5`) and AWS provider (`~> 5.0`) configuration |
| `variables.tf` | Deployment inputs, defaults, and secret length validations |
| `networking.tf` | VPC (`10.0.0.0/16`), IGW, NAT Gateway, 8 subnets across 2 AZs, and 3 route tables |
| `security.tf` | Layered security groups (`ALB -> Frontend/Backend -> RDS`) |
| `load-balancer.tf` | Public ALB, health-checked target groups, and path routing (`/api/*`, `/docs`, `/docs/*`) |
| `frontend.tf` | Ubuntu 24.04 x86_64 AMI lookup, Launch Template (25 GB encrypted gp3, IMDSv2), ASG (1–2), CPU target tracking policy |
| `backend.tf` | Backend Launch Template (shared `JWT_SECRET`, URL-encoded RDS SSL URL, ALB `FRONTEND_URL`), ASG (1–2), CPU target tracking policy |
| `database.tf` | Private, encrypted RDS PostgreSQL 16 (`db.t3.micro`, 20–30 GB gp3) |
| `output.tf` | Outputs for app URL, health check, Swagger URL, ALB DNS, RDS endpoint, VPC ID, and ASG names |
| `user-data/frontend.sh` | Swap setup, NAT readiness wait, Docker install, Next.js build (`NEXT_PUBLIC_API_URL=""`), health check |
| `user-data/backend.sh` | Swap setup, NAT readiness wait, Docker install, NestJS build, RDS SSL startup, health check |

## Key Hardening Details

- **OOM & disk protection:** Defaults to `t3.medium` with 25 GB encrypted `gp3` root volumes and a 2 GB swapfile (so `t3.small` also builds reliably).
- **RDS SSL compatibility:** Appends `sslmode=require` to `DATABASE_URL` and URL-encodes `db_username` / `db_password`.
- **Multi-instance auth consistency:** Passes a single shared `jwt_secret` (≥ 32 chars) from Terraform to all backend ASG instances instead of generating random per-instance secrets.
- **NAT startup ordering:** ASGs wait for `aws_nat_gateway.main` and `aws_route_table_association.application`, and user-data retries outbound checks before `apt-get update`.
- **Auto Scaling & rolling updates:** Both ASGs include `TargetTrackingScaling` (70% average CPU) and `Rolling` instance refresh.
- **IMDSv2 & least privilege:** Both launch templates enforce IMDSv2 (`http_tokens = "required"`, `hop_limit = 2`) with `LabInstanceProfile` for SSM Session Manager access (no public SSH port open).

## Deploy on AWS Academy Learner Lab

1. Start your Learner Lab session and paste your temporary AWS CLI credentials into your terminal:
   ```bash
   export AWS_DEFAULT_REGION="us-east-1"
   aws sts get-caller-identity
   ```

2. Create your local variable file (ignored by Git):
   ```bash
   cp terraform/terraform.tfvars.example terraform/terraform.tfvars
   ```
   Fill in strong values for:
   - `db_password`
   - `jwt_secret` (at least 32 characters — e.g. `openssl rand -hex 32`)
   - `admin_password` (at least 24 characters — e.g. `openssl rand -hex 24`)

3. Initialize, validate, plan, and apply:
   ```bash
   terraform -chdir=terraform init
   terraform -chdir=terraform validate
   terraform -chdir=terraform plan
   terraform -chdir=terraform apply
   ```

4. Check outputs and verify health (allow ~5–8 minutes on first boot while RDS initializes and Docker builds run):
   ```bash
   terraform -chdir=terraform output
   curl "$(terraform -chdir=terraform output -raw api_health_url)"
   ```

## Troubleshooting

Because instances run in private subnets without SSH, inspect logs through **AWS Systems Manager → Session Manager** (enabled by `LabInstanceProfile`):

```bash
sudo tail -n 200 /var/log/user-data.log
sudo docker ps -a
sudo docker logs --tail 200 cloudops-backend   # or cloudops-frontend
```

Also verify target group health in **EC2 → Target Groups**:
- `cloudops-manager-frontend` (port `3000`, path `/`)
- `cloudops-manager-backend` (port `3001`, path `/api/health`)

## Teardown

When finished, destroy all AWS resources to avoid ongoing charges:

```bash
terraform -chdir=terraform destroy
```

> **Note:** RDS is configured with `skip_final_snapshot = true` and `deletion_protection = false` for easy lab cleanup.
