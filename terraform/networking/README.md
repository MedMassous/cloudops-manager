# CloudOps Manager - AWS Networking and Application

This is a separate Terraform root for the new AWS environment. It deliberately has its own state and does not manage or modify the existing EC2 deployment in the root `terraform/` directory.

## Architecture

- One VPC: `10.0.0.0/16`
- Two public and two private subnets across two Availability Zones
- Internet Gateway and public/private route tables
- Public Application Load Balancer (HTTP)
- EC2 Launch Template using Ubuntu 24.04 and `t3.medium`
- Auto Scaling Group: minimum 1, desired 1, maximum 2
- CPU target tracking policy (60% average CPU)
- Private PostgreSQL 16 RDS instance
- SSM Parameter Store SecureString parameters for shared application secrets
- Docker Compose application stack using RDS (no local PostgreSQL container)

The existing EC2 deployment in `terraform/` is separate and remains untouched.

## Network and security

The ALB accepts public HTTP on port 80. Application instances accept port 80 only from the ALB security group. PostgreSQL port 5432 is accepted only from the application security group.

Application instances are placed in public subnets to obtain outbound internet access without a NAT Gateway. Their public IP addresses are not allowed to receive direct application traffic through the security group. RDS remains private in the private subnets.

This learning environment uses HTTP, not HTTPS. Do not use real credentials or sensitive production data.

## Shared secrets

Terraform generates the RDS password, JWT signing secret, and initial administrator password. It stores the application connection string and shared values as SSM Parameter Store SecureString parameters. EC2 instances retrieve them at boot using the existing `LabInstanceProfile`.

Terraform state contains these secret values. Keep `terraform.tfstate` private, never commit it, and do not share `terraform output -raw rds_master_password` or state contents.

The application uses the same JWT secret and administrator credentials on every Auto Scaling instance. Prisma migrations and the idempotent administrator seed run when each backend container starts.

## Prerequisites

- Active AWS Academy Learner Lab session
- AWS CLI configured with the temporary lab credentials
- Terraform 1.10 or newer
- Existing IAM instance profile named `LabInstanceProfile`
- Existing EC2 key pair named `vockey` in `us-east-1`

## Deploy

From the repository root:

```bash
cd terraform/networking
aws sts get-caller-identity
terraform init
terraform fmt -recursive
terraform validate
terraform plan
```

Review the complete plan carefully. It should add the ALB, launch template, Auto Scaling Group, scaling policy, SSM parameters, and related security group rules while retaining the existing VPC and RDS resources.

Only if the plan is correct:

```bash
terraform apply
```

Wait for the EC2 instance to finish its first boot and for the ALB target to become healthy. The first boot builds Docker images and can take several minutes.

## Verify

```bash
terraform output application_url
aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names cloudops-manager-asg --region us-east-1
aws elbv2 describe-target-health --target-group-arn "$(aws elbv2 describe-target-groups --names cloudops-manager-app --region us-east-1 --query 'TargetGroups[0].TargetGroupArn' --output text)" --region us-east-1
```

Open the URL from `terraform output application_url`.

The initial administrator email is available with:

```bash
terraform output -raw initial_admin_email
```

Retrieve the generated initial administrator password only when needed:

```bash
terraform output -raw initial_admin_password
```

Keep that password private. It is also stored as an encrypted SSM parameter and in the local Terraform state.


## Costs and cleanup

The ALB, EC2 instances, EBS volumes, RDS, public IPv4 addresses, and data transfer can incur charges. The Auto Scaling Group may run two `t3.medium` instances during CPU scaling. Check the Learner Lab budget and stop or destroy resources when finished.

To remove only this new environment, first review the destroy plan from this directory. RDS has `skip_final_snapshot = true`, so destroying it permanently deletes its database unless a snapshot is created first. Never run Terraform commands from the existing root `terraform/` directory to manage this environment.
