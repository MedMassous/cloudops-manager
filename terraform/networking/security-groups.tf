resource "aws_security_group" "application" {
  name        = "${var.project_name}-application-sg"
  description = "Security group for CloudOps Manager application instances."
  vpc_id      = aws_vpc.main.id

  # Application ingress will be restricted to the ALB in the compute layer.
  # Outbound access is required for package/image downloads in this learning setup.
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-application-sg"
  }
}

resource "aws_security_group" "database" {
  name        = "${var.project_name}-database-sg"
  description = "Allow PostgreSQL only from CloudOps Manager application instances."
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "PostgreSQL from the application security group"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.application.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-database-sg"
  }
}
