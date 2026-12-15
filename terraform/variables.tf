variable "aws_region" {
  description = "AWS deployment region"
  type        = string
  default     = "us-east-1"
}

variable "vpc_id" {
  description = "Existing default VPC ID"
  type        = string
  default     = "vpc-0e4cb04fae6b84828"
}

variable "subnet_id" {
  description = "Existing default subnet in us-east-1a"
  type        = string
  default     = "subnet-059b83db0ae912dc3"
}

variable "key_name" {
  description = "Existing EC2 SSH key pair"
  type        = string
  default     = "vockey"
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.medium"
}

variable "allowed_ssh_cidr" {
  description = "Your public IPv4 address in CIDR notation (for example, 203.0.113.10/32). Do not use 0.0.0.0/0."
  type        = string

  validation {
    condition     = can(cidrnetmask(var.allowed_ssh_cidr)) && var.allowed_ssh_cidr != "0.0.0.0/0"
    error_message = "Set allowed_ssh_cidr to your public IP with /32. SSH must not be open to the internet."
  }
}
