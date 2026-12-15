# Terraform deployment

## Requirements

- Terraform 1.10 or newer
- AWS CLI configured with credentials that can manage the S3 state bucket and the deployment resources
- An existing EC2 key pair in the selected AWS region

## 1. Create the remote state bucket

Choose a globally unique bucket name and replace `YOUR_UNIQUE_BUCKET_NAME` below. The default deployment region is `us-east-1`.

```bash
export TF_STATE_BUCKET="YOUR_UNIQUE_BUCKET_NAME"

aws s3api create-bucket --bucket "$TF_STATE_BUCKET" --region us-east-1

aws s3api put-bucket-versioning \
  --bucket "$TF_STATE_BUCKET" \
  --versioning-configuration Status=Enabled

aws s3api put-public-access-block \
  --bucket "$TF_STATE_BUCKET" \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

aws s3api put-bucket-encryption \
  --bucket "$TF_STATE_BUCKET" \
  --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
```

Keep this bucket. Terraform state contains infrastructure metadata and must not be committed to Git.

## 2. Configure deployment inputs

Get your current public IPv4 address, then create `terraform.tfvars` (this file is ignored by Git):

```hcl
allowed_ssh_cidr = "YOUR_PUBLIC_IP/32"
```

Review `aws_region`, `vpc_id`, `subnet_id`, and `key_name` in `variables.tf`. The configured VPC, subnet, and key pair must exist in the selected AWS region.

## 3. Initialize and deploy

Run from the `terraform/` directory:

```bash
terraform init \
  -backend-config="bucket=$TF_STATE_BUCKET" \
  -backend-config="key=cloudops-manager/terraform.tfstate" \
  -backend-config="region=us-east-1" \
  -backend-config="encrypt=true" \
  -backend-config="use_lockfile=true"

terraform fmt -check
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

Use the printed `ADMIN_EMAIL` and `ADMIN_PASSWORD` to sign in, then change the password from the application if password management is available.

## 5. Troubleshooting first boot

Cloud-init and deployment logs:

```bash
sudo cloud-init status --long
sudo tail -n 200 /var/log/user-data.log
cd /home/ubuntu/cloudops-manager
sudo docker compose --env-file .env -f docker-compose.prod.yml ps
sudo docker compose --env-file .env -f docker-compose.prod.yml logs --tail=200
```

The application is exposed over HTTP on port 80. HTTPS is not configured by this Terraform stack yet; do not expose port 443 until TLS termination is configured.
