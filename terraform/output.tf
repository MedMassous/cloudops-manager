output "application_url" {
  description = "Public URL of the CloudOps Manager frontend behind the ALB"
  value       = "http://${aws_lb.main.dns_name}"
}

output "api_health_url" {
  description = "Public health check URL for the backend API"
  value       = "http://${aws_lb.main.dns_name}/api/health"
}

output "swagger_url" {
  description = "Public Swagger OpenAPI documentation URL"
  value       = "http://${aws_lb.main.dns_name}/docs"
}

output "load_balancer_dns" {
  description = "DNS name of the Application Load Balancer"
  value       = aws_lb.main.dns_name
}

output "database_endpoint" {
  description = "Private endpoint address of the RDS PostgreSQL instance"
  value       = aws_db_instance.main.address
}

output "vpc_id" {
  description = "VPC ID of the three-tier deployment"
  value       = aws_vpc.main.id
}

output "frontend_asg_name" {
  description = "Name of the frontend Auto Scaling Group"
  value       = aws_autoscaling_group.frontend.name
}

output "backend_asg_name" {
  description = "Name of the backend Auto Scaling Group"
  value       = aws_autoscaling_group.backend.name
}
