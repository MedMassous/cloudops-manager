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
