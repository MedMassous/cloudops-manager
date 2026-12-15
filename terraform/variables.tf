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
