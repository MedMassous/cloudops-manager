resource "aws_db_subnet_group" "main" {
  name        = "${var.project_name}-db-subnets"
  description = "Private subnets for CloudOps Manager RDS."
  subnet_ids  = [for subnet in aws_subnet.private : subnet.id]

  tags = {
    Name = "${var.project_name}-db-subnets"
  }
}

resource "random_password" "db_master" {
  length  = 32
  special = false
}

resource "aws_db_instance" "postgres" {
  identifier = "${var.project_name}-postgres"

  engine         = "postgres"
  engine_version = "16.16"
  instance_class = "db.t4g.micro"

  db_name  = "cloudops"
  username = "cloudops_admin"
  password = random_password.db_master.result
  port     = 5432

  allocated_storage     = 20
  storage_type          = "gp3"
  storage_encrypted     = true
  auto_minor_version_upgrade = true

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.database.id]
  publicly_accessible    = false
  multi_az               = false

  backup_retention_period = 1
  copy_tags_to_snapshot   = true
  deletion_protection     = false
  skip_final_snapshot     = true
  delete_automated_backups = true
  apply_immediately       = true

  tags = {
    Name = "${var.project_name}-postgres"
  }
}
