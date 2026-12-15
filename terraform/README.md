# Terraform deployment

## Requirements

- Terraform 1.10 or newer
- AWS CLI credentials configured for the account and region
- An existing EC2 key pair in the selected AWS region
- Permissions to create the S3 state bucket and the deployment resources

## 1. Create the remote state bucket

The separate `bootstrap/` configuration uses the AWS CLI to create a private S3 bucket with versioning, server-side encryption, public-access blocking, ownership controls, and a policy that denies insecure transport. It deliberately avoids the AWS Terraform provider for S3 bucket management: the AWS Learner Lab service control policy explicitly denies `s3:GetBucketObjectLockConfiguration`, which the provider calls while reading an `aws_s3_bucket` resource.

Choose a globally unique bucket name and create a local `terraform.tfvars` file inside `terraform/bootstrap/`:

```hcl
state_bucket_name = "your-globally-unique-cloudops-tfstate-name"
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

Keep the bootstrap state file private and backed up. The bootstrap configuration deliberately does not use the S3 backend it creates. `terraform destroy` removes only the Terraform tracking resource; it does not delete the S3 bucket.

## 2. Configure deployment inputs

Create `terraform/terraform.tfvars` (ignored by Git):

```hcl
allowed_ssh_cidr = "YOUR_PUBLIC_IP/32"
```

Review `aws_region`, `vpc_id`, `subnet_id`, and `key_name` in `variables.tf`. The VPC, subnet, and EC2 key pair must exist in the selected AWS region.

## 3. Initialize and deploy the application infrastructure

Run from the `terraform/` directory, replacing the bucket name with the value from the bootstrap output:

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

The S3 backend uses bucket versioning for state recovery and S3 native lockfiles to prevent concurrent state writes. Do not commit local state, `.tfvars`, or backend credentials.

## 4. Initial administrator login

The EC2 user-data script generates a unique administrator password and stores it in the instance's root-owned deployment environment file. After connecting to the instance, retrieve it with:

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
