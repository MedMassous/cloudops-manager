#!/usr/bin/env bash
set -euo pipefail

# Run from any directory. This script discovers the default VPC/subnet,
# uses the Learner Lab vockey key pair, and creates the Terraform state bucket.

TERRAFORM_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REGION="${AWS_DEFAULT_REGION:-us-east-1}"
KEY_NAME="vockey"

for command in aws terraform curl; do
  command -v "$command" >/dev/null 2>&1 || {
    echo "Missing required command: $command"
    exit 1
  }
done

echo "Checking AWS Academy credentials..."
ACCOUNT_ID="$(aws sts get-caller-identity --query Account --output text)"
echo "Connected to AWS account: $ACCOUNT_ID"

echo "Finding the default VPC and subnet in $REGION..."
VPC_ID="$(aws ec2 describe-vpcs --region "$REGION" --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)"
if [[ -z "$VPC_ID" || "$VPC_ID" == "None" ]]; then
  echo "No default VPC found in $REGION. Ask your AWS lab administrator to provide a VPC and subnet."
  exit 1
fi

SUBNET_ID="$(aws ec2 describe-subnets --region "$REGION" --filters "Name=vpc-id,Values=$VPC_ID" Name=default-for-az,Values=true --query 'Subnets[0].SubnetId' --output text)"
if [[ -z "$SUBNET_ID" || "$SUBNET_ID" == "None" ]]; then
  echo "No default subnet found in VPC $VPC_ID."
  exit 1
fi

aws ec2 describe-key-pairs --region "$REGION" --key-names "$KEY_NAME" >/dev/null 2>&1 || {
  echo "The EC2 key pair '$KEY_NAME' was not found in $REGION."
  echo "Create/select the Learner Lab key pair or update KEY_NAME in terraform/deploy.sh."
  exit 1
}

SSH_CIDR="$(curl -4 -fsS https://checkip.amazonaws.com | tr -d '\n')/32"
BUCKET_NAME="cloudops-manager-tfstate-$ACCOUNT_ID"

echo
echo "Deployment settings:"
echo "  Region:       $REGION"
echo "  VPC:          $VPC_ID"
echo "  Subnet:       $SUBNET_ID"
echo "  EC2 key pair: $KEY_NAME"
echo "  SSH allowed:  $SSH_CIDR"
echo "  State bucket: $BUCKET_NAME"
echo
read -r -p "Press Enter to continue, or Ctrl+C to cancel. "

# Generate ignored local Terraform variable files only when they do not exist.
BOOTSTRAP_VARS="$TERRAFORM_DIR/bootstrap/terraform.tfvars"
MAIN_VARS="$TERRAFORM_DIR/terraform.tfvars"

if [[ ! -f "$BOOTSTRAP_VARS" ]]; then
  cat > "$BOOTSTRAP_VARS" <<EOF
aws_region        = "$REGION"
state_bucket_name = "$BUCKET_NAME"
EOF
else
  echo "Keeping existing $BOOTSTRAP_VARS"
fi

if [[ ! -f "$MAIN_VARS" ]]; then
  cat > "$MAIN_VARS" <<EOF
aws_region       = "$REGION"
vpc_id           = "$VPC_ID"
subnet_id        = "$SUBNET_ID"
key_name         = "$KEY_NAME"
instance_type    = "t3.medium"
allowed_ssh_cidr = "$SSH_CIDR"
EOF
else
  echo "Keeping existing $MAIN_VARS"
fi

echo
echo "Creating/checking the Terraform state bucket..."
terraform -chdir="$TERRAFORM_DIR/bootstrap" init
terraform -chdir="$TERRAFORM_DIR/bootstrap" validate
terraform -chdir="$TERRAFORM_DIR/bootstrap" apply -auto-approve
BUCKET_NAME="$(terraform -chdir="$TERRAFORM_DIR/bootstrap" output -raw state_bucket_name)"

echo
echo "Preparing the EC2 deployment..."
terraform -chdir="$TERRAFORM_DIR" init -reconfigure \
  -backend-config="bucket=$BUCKET_NAME" \
  -backend-config="key=cloudops-manager/terraform.tfstate" \
  -backend-config="region=$REGION" \
  -backend-config="encrypt=true" \
  -backend-config="use_lockfile=true"

terraform -chdir="$TERRAFORM_DIR" fmt -check -recursive
terraform -chdir="$TERRAFORM_DIR" validate
terraform -chdir="$TERRAFORM_DIR" plan

echo
echo "Review the plan above. Terraform will now ask for approval before creating AWS resources."
terraform -chdir="$TERRAFORM_DIR" apply

echo
echo "Deployment command finished. Get your application address with:"
echo "  terraform -chdir=\"$TERRAFORM_DIR\" output -raw public_ip"
echo "First boot can take several minutes. See terraform/README.md for login and troubleshooting."
