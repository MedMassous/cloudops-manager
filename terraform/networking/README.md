# CloudOps Manager - AWS Networking

This is a separate Terraform root for the new AWS environment. It deliberately has its own state and does not manage or modify the existing EC2 deployment.

## Resources

- One custom VPC: `10.0.0.0/16`
- Two public subnets across two available Availability Zones
- Two private subnets across the same Availability Zones
- One Internet Gateway
- One public route table with a default route to the Internet Gateway
- One private route table with only the VPC-local route
- Explicit subnet-to-route-table associations
- VPC DNS support and DNS hostnames

No EC2, RDS, load balancer, NAT Gateway, Elastic IP, security group, or paid networking service is created in this phase.

## Why there is no NAT Gateway

The private subnets are reserved for RDS and do not need general internet access. The NAT Gateway is intentionally omitted to avoid its recurring hourly and data-processing charges.

The public subnets automatically assign public IPv4 addresses to instances launched there. Later, application instances will accept inbound application traffic only from the ALB security group. Their public IPs are for outbound access and are not intended as public application endpoints.

## Prerequisites

- An active AWS Academy Learner Lab session.
- AWS CLI credentials copied from the Learner Lab's AWS Details panel.
- Terraform 1.10 or newer.
- AWS CLI configured with the lab-provided temporary credentials.

Do not put temporary AWS credentials in Terraform files or commit them to Git.

## Verify the account and region first

Run these commands in the same terminal where Terraform will run:

```bash
aws sts get-caller-identity
aws ec2 describe-availability-zones --region us-east-1 --state available
terraform version
```

Confirm that the AWS account is your Learner Lab account and that the region is `us-east-1`.

Learner Lab permissions and service allowlists can vary by course and lab version. The successful identity check does not guarantee that every later AWS service is permitted.

## Deploy only the networking layer

From the repository root:

```bash
cd terraform/networking
terraform init
terraform fmt -check
terraform validate
terraform plan
```

Review the plan. It should create only the VPC, subnets, Internet Gateway, route tables, route, and associations described above.

Only if the plan is correct:

```bash
terraform apply
```

## Verify

```bash
terraform output
aws ec2 describe-vpcs --filters "Name=tag:Name,Values=cloudops-manager-vpc" --region us-east-1
aws ec2 describe-subnets --filters "Name=vpc-id,Values=$(terraform output -raw vpc_id)" --region us-east-1
```

Expected network layout:

| Subnet | CIDR | Route |
|---|---|---|
| Public A | 10.0.1.0/24 | 0.0.0.0/0 -> Internet Gateway |
| Public B | 10.0.2.0/24 | 0.0.0.0/0 -> Internet Gateway |
| Private A | 10.0.11.0/24 | VPC-local only |
| Private B | 10.0.12.0/24 | VPC-local only |

## State isolation and existing deployment

Terraform state for this layer is local to this directory. Keep the generated `terraform.tfstate` file safe and do not commit it. The existing deployment continues using its own Terraform root and remote state configuration.

Do not run `terraform destroy` from the existing `terraform/` root. Do not change the existing EC2 resources during this phase.

## Cost and cleanup

The VPC, subnets, route tables, route table associations, and Internet Gateway have no hourly resource charge. Data transfer and public IPv4 usage can still incur charges when later resources are launched.

When you intentionally want to remove only this networking layer, first make sure no later resources depend on it, then run `terraform destroy` from this directory and review the plan carefully.
