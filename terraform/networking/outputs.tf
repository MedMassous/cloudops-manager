output "vpc_id" {
  description = "ID of the CloudOps Manager VPC."
  value       = aws_vpc.main.id
}

output "vpc_cidr" {
  description = "IPv4 CIDR block of the VPC."
  value       = aws_vpc.main.cidr_block
}

output "availability_zones" {
  description = "Availability Zones used by the network."
  value       = local.availability_zones
}

output "public_subnet_ids" {
  description = "Public subnet IDs, keyed by subnet name."
  value       = { for key, subnet in aws_subnet.public : key => subnet.id }
}

output "private_subnet_ids" {
  description = "Private subnet IDs, keyed by subnet name."
  value       = { for key, subnet in aws_subnet.private : key => subnet.id }
}

output "internet_gateway_id" {
  description = "ID of the VPC Internet Gateway."
  value       = aws_internet_gateway.main.id
}

output "public_route_table_id" {
  description = "ID of the public route table."
  value       = aws_route_table.public.id
}

output "private_route_table_id" {
  description = "ID of the private route table."
  value       = aws_route_table.private.id
}

output "application_security_group_id" {
  description = "Security group ID to attach to CloudOps Manager application instances."
  value       = aws_security_group.application.id
}

output "load_balancer_security_group_id" {
  description = "Security group ID protecting the public application load balancer."
  value       = aws_security_group.load_balancer.id
}

output "database_security_group_id" {
  description = "Security group ID protecting the RDS PostgreSQL instance."
  value       = aws_security_group.database.id
}

output "rds_endpoint" {
  description = "Private DNS endpoint for the RDS PostgreSQL instance."
  value       = aws_db_instance.postgres.address
}

output "rds_port" {
  description = "Port used by the RDS PostgreSQL instance."
  value       = aws_db_instance.postgres.port
}

output "rds_database_name" {
  description = "Initial database name created in RDS."
  value       = aws_db_instance.postgres.db_name
}

output "rds_master_username" {
  description = "Master username for the RDS PostgreSQL instance."
  value       = aws_db_instance.postgres.username
}

output "rds_master_password" {
  description = "Generated RDS master password. Stored in Terraform state; do not expose or commit state."
  value       = random_password.db_master.result
  sensitive   = true
}

output "application_url" {
  description = "Public HTTP URL for CloudOps Manager through the ALB."
  value       = "http://${aws_lb.application.dns_name}"
}

output "application_load_balancer_dns" {
  description = "DNS name of the public application load balancer."
  value       = aws_lb.application.dns_name
}

output "autoscaling_group_name" {
  description = "Name of the CloudOps Manager Auto Scaling Group."
  value       = aws_autoscaling_group.application.name
}

output "initial_admin_email" {
  description = "Email address of the initial CloudOps Manager administrator."
  value       = var.admin_email
}

output "initial_admin_password" {
  description = "Generated initial administrator password. Retrieve only when needed and keep it private."
  value       = random_password.admin.result
  sensitive   = true
}
