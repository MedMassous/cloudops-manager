resource "random_password" "app_jwt" {
  length  = 64
  special = false
}

resource "random_password" "admin" {
  length  = 32
  special = false
}

locals {
  ssm_parameter_prefix = "/${var.project_name}/production"
  database_url = "postgresql://${aws_db_instance.postgres.username}:${random_password.db_master.result}@${aws_db_instance.postgres.address}:${aws_db_instance.postgres.port}/${aws_db_instance.postgres.db_name}?schema=public&sslmode=require"
}

resource "aws_ssm_parameter" "database_url" {
  name        = "${local.ssm_parameter_prefix}/DATABASE_URL"
  description = "CloudOps Manager RDS connection string"
  type        = "SecureString"
  value       = local.database_url
}

resource "aws_ssm_parameter" "jwt_secret" {
  name        = "${local.ssm_parameter_prefix}/JWT_SECRET"
  description = "Shared JWT signing secret for all application instances"
  type        = "SecureString"
  value       = random_password.app_jwt.result
}

resource "aws_ssm_parameter" "admin_email" {
  name        = "${local.ssm_parameter_prefix}/ADMIN_EMAIL"
  description = "Initial CloudOps Manager administrator email"
  type        = "SecureString"
  value       = var.admin_email
}

resource "aws_ssm_parameter" "admin_password" {
  name        = "${local.ssm_parameter_prefix}/ADMIN_PASSWORD"
  description = "Initial CloudOps Manager administrator password"
  type        = "SecureString"
  value       = random_password.admin.result
}
