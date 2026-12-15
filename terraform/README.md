# Terraform deployment

## Requirements

- Terraform 1.10 or newer
- AWS CLI v2 with an active AWS Academy Learner Lab session and temporary credentials exported in the current terminal
- An existing EC2 key pair in the selected AWS region
- Permissions to create the S3 state bucket and the deployment resources

## 1. Create the remote state bucket

The separate `bootstrap/` configuration uses the AWS CLI to create a private S3 bucket with versioning, server-side encryption, public-access blocking, ownership controls, and a policy that denies insecure transport. It deliberately avoids the AWS Terraform provider for S3 bucket management: the AWS Learner Lab service control policy explicitly denies `s3:GetBucketObjectLockConfiguration`, which the provider calls while reading an `aws_s3_bucket` resource.

Start Learner Lab and copy the temporary AWS CLI credentials from **AWS Details → Show**. Export all three values in the same terminal where you will run Terraform:

```bash
export AWS_ACCESS_KEY_ID="PASTE_LEARNER_LAB_ACCESS_KEY"
export AWS_SECRET_ACCESS_KEY="PASTE_LEARNER_LAB_SECRET_KEY"
export AWS_SESSION_TOKEN="PASTE_LEARNER_LAB_SESSION_TOKEN"
export AWS_DEFAULT_REGION="us-east-1"
aws sts get-caller-identity
```

Do not use `aws configure` for the temporary Learner Lab session. Refresh these values whenever the lab expires or restarts.

Choose a globally unique bucket name and create a local `terraform.tfvars` file inside `terraform/bootstrap/`:

```hcl
state_bucket_name = "med-massous-cloud-ops-test"
aws_region        = "us-east-1"
```

Then run:

```bash
cd terraform/bootstrap
terraform init
terraform fmt -check
terraform validate
terraform plan
terraform apply
terraform output
```

Move into the main Terraform directory before creating the deployment variables:

```bash
cd ..
pwd
```

The current directory should now be the repository's `terraform/` directory. Create `terraform.tfvars` here (this is the main deployment configuration, separate from `bootstrap/terraform.tfvars`).

The bootstrap calls the AWS CLI through a Terraform `terraform_data` resource. It does not use the AWS Terraform provider for S3 bucket management because the Learner Lab SCP explicitly denies the provider's `s3:GetBucketObjectLockConfiguration` read. If the earlier failed attempt already created this bucket in the same account, the script handles `BucketAlreadyOwnedByYou` and applies the remaining configuration. All AWS CLI calls are still subject to Learner Lab restrictions.

Keep the bootstrap state file private and backed up. The bootstrap configuration deliberately does not use the S3 backend it creates. `terraform destroy` removes only the Terraform tracking resource; it does not delete the S3 bucket.

## 2. Configure deployment inputs

Create `terraform/terraform.tfvars` (ignored by Git):

```hcl
aws_region       = "us-east-1"
vpc_id           = "YOUR_VPC_ID"
subnet_id        = "YOUR_SUBNET_ID"
key_name         = "vockey"
instance_type    = "t3.medium"
allowed_ssh_cidr = "YOUR_PUBLIC_IP/32"
```

Get your current public IPv4 address with `curl -4 https://checkip.amazonaws.com` and append `/32`. Do not use `0.0.0.0/0` for SSH.

The VPC, subnet, and EC2 key pair must exist in the selected AWS region. The IDs currently set as defaults in `variables.tf` are account/region-specific; verify them in the active Learner Lab and override them here if necessary. The subnet must have outbound internet access so EC2 User Data can install Docker and clone the GitHub repository.

## 3. Initialize and deploy the application infrastructure

Run from the `terraform/` directory (one level above `bootstrap/`), replacing the bucket name with the exact value from the bootstrap output. The backend region must be the bucket's region:

```bash
terraform init \
  -backend-config="bucket=YOUR_STATE_BUCKET_NAME" \
  -backend-config="key=cloudops-manager/terraform.tfstate" \
  -backend-config="region=us-east-1" \
  -backend-config="encrypt=true" \
  -backend-config="use_lockfile=true"

terraform fmt -check -recursive
terraform validate
terraform plan
terraform apply
```

The S3 backend uses bucket versioning for state recovery and S3 native lockfiles to prevent concurrent state writes. Before continuing, confirm the Learner Lab credentials are still active with `aws sts get-caller-identity`. Do not commit local state, `.tfvars`, or AWS credentials.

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
