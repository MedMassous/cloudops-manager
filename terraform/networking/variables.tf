variable "aws_region" {
  description = "AWS region for the new CloudOps Manager network."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Prefix used for resource names."
  type        = string
  default     = "cloudops-manager"
}

variable "vpc_cidr" {
  description = "IPv4 CIDR block for the VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for the two public subnets."
  type        = map(string)
  default = {
    public_a = "10.0.1.0/24"
    public_b = "10.0.2.0/24"
  }

  validation {
    condition = (
      length(var.public_subnet_cidrs) == 2 &&
      contains(keys(var.public_subnet_cidrs), "public_a") &&
      contains(keys(var.public_subnet_cidrs), "public_b")
    )
    error_message = "The public subnet CIDRs must contain public_a and public_b only."
  }
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for the two private subnets."
  type        = map(string)
  default = {
    private_a = "10.0.11.0/24"
    private_b = "10.0.12.0/24"
  }

  validation {
    condition = (
      length(var.private_subnet_cidrs) == 2 &&
      contains(keys(var.private_subnet_cidrs), "private_a") &&
      contains(keys(var.private_subnet_cidrs), "private_b")
    )
    error_message = "The private subnet CIDRs must contain private_a and private_b only."
  }
}

variable "instance_type" {
  description = "EC2 instance type for CloudOps Manager application instances."
  type        = string
  default     = "t3.medium"
}

variable "key_pair_name" {
  description = "Existing EC2 key pair name in the target AWS region."
  type        = string
  default     = "vockey"
}

variable "instance_profile_name" {
  description = "Existing AWS Academy EC2 instance profile."
  type        = string
  default     = "LabInstanceProfile"
}

variable "repository_url" {
  description = "Git repository URL cloned by application instances."
  type        = string
  default     = "https://github.com/MedMassous/cloudops-manager.git"
}

variable "repository_branch" {
  description = "Git branch containing the AWS deployment configuration."
  type        = string
  default     = "feat/aws-networking"
}

variable "admin_email" {
  description = "Email address for the initial CloudOps Manager administrator."
  type        = string
  default     = "admin@cloudops.local"
}
