# Terraform deployment

## Quick deployment (recommended)

You do not need to create Terraform variable files or run the bootstrap commands manually. The repository includes a helper that performs the setup for you.

### 1. Install the tools

Install:
- [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)
- [Terraform 1.10 or newer](https://developer.hashicorp.com/terraform/install)

### 2. Paste your Learner Lab credentials once

1. Start your AWS Academy Learner Lab.
2. Open **AWS Details → Show → AWS CLI**.
3. Copy the complete AWS CLI credentials block and paste it once into the same terminal.
4. Set the region and verify the connection:

```bash
export AWS_DEFAULT_REGION="us-east-1"
aws sts get-caller-identity
```

The copied block contains three temporary values. AWS Academy requires all three; the helper cannot replace or bypass them. You do not need `aws configure`. When the lab session expires, paste a fresh credentials block.

### 3. Run the deployment helper

From the repository root:

```bash
bash terraform/deploy.sh
```

The script automatically:
- Detects the default VPC and subnet in the selected region.
- Checks for the Learner Lab `vockey` EC2 key pair.
- Detects your public IPv4 address and limits SSH access to that address.
- Creates/configures the S3 bucket used for Terraform state.
- Initializes, validates, and plans the EC2 deployment.
- Shows the plan and asks for your approval before creating AWS resources.

Press Enter at the confirmation prompt, review the Terraform plan, then approve the apply when prompted.

The script creates local variable files if they do not already exist. Existing files are preserved. These files are ignored by Git and must not be committed.

### What you need before running

- An active Learner Lab session with valid credentials.
- The `vockey` key pair in the selected region (default: `us-east-1`).
- A default VPC and at least one default subnet in that region.
- Learner Lab permission for the required S3 and EC2 actions.

The script does not bypass Learner Lab service control policies. If it reports that a default VPC, subnet, or key pair is missing, or AWS denies an API action, use the manual configuration notes below or the error message to identify the missing permission.

## Manual configuration (advanced)

The following steps are only needed if you cannot use the helper script or want to customize the infrastructure.

### Create the remote state bucket

The separate `bootstrap/` configuration uses the AWS CLI to create a private S3 bucket with versioning, server-side encryption, public-access blocking, ownership controls, and a policy that denies insecure transport. It avoids the AWS Terraform provider for S3 bucket management because the Learner Lab service control policy explicitly denies the provider's `s3:GetBucketObjectLockConfiguration` read.

If running manually, create `bootstrap/terraform.tfvars` with a globally unique bucket name and region:

```hcl
aws_region        = "us-east-1"
state_bucket_name = "YOUR_UNIQUE_BUCKET_NAME"
```

Then run:

```bash
cd terraform/bootstrap
terraform init
terraform validate
terraform plan
terraform apply
```

### Configure the EC2 deployment

From the `terraform/` directory (one level above `bootstrap/`), create `terraform.tfvars`:

```hcl
aws_region       = "us-east-1"
vpc_id           = "YOUR_VPC_ID"
subnet_id        = "YOUR_SUBNET_ID"
key_name         = "vockey"
instance_type    = "t3.medium"
allowed_ssh_cidr = "YOUR_PUBLIC_IP/32"
```

Get your public IP with `curl -4 https://checkip.amazonaws.com`. The VPC, subnet, and key pair must exist in the selected region. The subnet needs internet access for EC2 User Data to install Docker and clone the repository. Never use `0.0.0.0/0` for SSH.

Initialize the backend using the same bucket name and region used by the bootstrap configuration:

```bash
terraform init \
  -backend-config="bucket=YOUR_UNIQUE_BUCKET_NAME" \
  -backend-config="key=cloudops-manager/terraform.tfstate" \
  -backend-config="region=us-east-1" \
  -backend-config="encrypt=true" \
  -backend-config="use_lockfile=true"

terraform fmt -check -recursive
terraform validate
terraform plan
terraform apply
```

Keep both `terraform.tfvars` files and the bootstrap local state private. Never commit credentials, variable files, or Terraform state.

## 4. Initial administrator login

The EC2 user-data script generates a unique administrator password and stores it in the instance's deployment `.env` file with restrictive mode `600` permissions (owned by the `ubuntu` user). After connecting to the instance, retrieve it with:

```bash
sudo grep '^ADMIN_' /home/ubuntu/cloudops-manager/.env
```

Use the printed `ADMIN_EMAIL` and `ADMIN_PASSWORD` to sign in. The database seed only creates the administrator if the account does not already exist, so restarting the backend will not reset a changed password.

## 5. Troubleshooting first boot

```bash
sudo cloud-init status --long
sudo tail -n 200 /var/log/user-data.log
cd /home/ubuntu/cloudops-manager
sudo docker compose --env-file .env -f docker-compose.prod.yml ps
sudo docker compose --env-file .env -f docker-compose.prod.yml logs --tail=200
```

The application is exposed over HTTP on port 80. HTTPS is not configured by this Terraform stack yet; do not expose port 443 until TLS termination is configured.

## 6. Git history cleanup after the previously committed state files

The state files have been removed from the current branch, but old Git commits may still contain them. A manual GitHub Actions workflow is available at **Actions → Purge Terraform state from Git history → Run workflow**. Enter `PURGE` when prompted.

This rewrites every branch and tag. Coordinate with collaborators and make a secure backup before running it. After it completes, everyone must re-clone the repository or reset their local refs to the rewritten history. GitHub may block the force-push if branch protection or repository rules prohibit it.
