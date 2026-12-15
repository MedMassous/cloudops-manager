resource "aws_security_group" "cloudops" {
  name        = "cloudops-manager-sg"
  description = "Security group for CloudOps Manager"
  vpc_id      = var.vpc_id

  ingress {
    description = "SSH access from the operator's IP only"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.allowed_ssh_cidr]
  }

  ingress {
    description = "HTTP access"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name      = "cloudops-manager-sg"
    Project   = "CloudOps Manager"
    ManagedBy = "Terraform"
  }
}
