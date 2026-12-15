output "state_bucket_name" {
  description = "S3 bucket name to use in the application Terraform backend configuration."
  value       = var.state_bucket_name
}

output "backend_init_command" {
  description = "Run this from the terraform/ directory after creating the bucket."
  value       = "terraform init -backend-config=\"bucket=${var.state_bucket_name}\" -backend-config=\"key=cloudops-manager/terraform.tfstate\" -backend-config=\"region=${var.aws_region}\" -backend-config=\"encrypt=true\" -backend-config=\"use_lockfile=true\""
}
