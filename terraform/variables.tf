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
  description = "Availability zones"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}
variable "instance_type" {
  type    = string
  default = "t3.micro"
}

variable "instance_profile_name" {
  type    = string
  default = "LabInstanceProfile"
}

variable "db_username" {
  type    = string
  default = "cloudops"
}

variable "db_password" {
  type      = string
  sensitive = true
}
variable "ami_id" {
  description = "Ubuntu 24.04 AMI ID for us-east-1"
  type        = string
}
variable "admin_email" {
  type    = string
  default = "admin@cloudops.local"
}

variable "admin_password" {
  type      = string
  sensitive = true
}
