variable "aws_region" {
  description = "AWS deployment region"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name used for AWS resources"
  type        = string
  default     = "cloudops-manager"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "demo"
}

variable "vpc_cidr" {
  description = "VPC CIDR block"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability zones for the multi-AZ three-tier layout (at least 2)"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]

  validation {
    condition     = length(var.availability_zones) >= 2
    error_message = "Provide at least 2 availability zones for ALB and RDS subnet groups."
  }
}

variable "instance_type" {
  description = "EC2 instance type for frontend and backend ASGs (t3.medium recommended; t3.small also works with swap)"
  type        = string
  default     = "t3.medium"
}

variable "instance_profile_name" {
  description = "IAM instance profile attached to EC2 instances (default works with AWS Academy Learner Lab)"
  type        = string
  default     = "LabInstanceProfile"
}

variable "ami_id" {
  description = "Optional Ubuntu 24.04 AMI ID override (defaults to latest x86_64 AMI in the selected region)"
  type        = string
  default     = ""
}

variable "git_repo_url" {
  description = "Git repository URL cloned on EC2 boot"
  type        = string
  default     = "https://github.com/MedMassous/cloudops-manager.git"
}

variable "git_branch" {
  description = "Git branch deployed on EC2 boot"
  type        = string
  default     = "main"
}

variable "db_engine_version" {
  description = "RDS PostgreSQL engine version"
  type        = string
  default     = "16"
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "db_username" {
  description = "Master username for RDS PostgreSQL"
  type        = string
  default     = "cloudops"
}

variable "db_password" {
  description = "Master password for RDS PostgreSQL"
  type        = string
  sensitive   = true
}

variable "jwt_secret" {
  description = "Shared JWT signing secret used by all backend instances (at least 32 characters)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.jwt_secret) >= 32
    error_message = "jwt_secret must be at least 32 characters long."
  }
}

variable "admin_email" {
  description = "Initial administrator email seeded on backend boot"
  type        = string
  default     = "admin@cloudops.local"
}

variable "admin_password" {
  description = "Initial administrator password (at least 24 characters, matching backend seed validation)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.admin_password) >= 24
    error_message = "admin_password must be at least 24 characters long."
  }
}
