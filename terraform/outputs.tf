output "instance_id" {
  value = aws_instance.cloudops.id
}

output "public_ip" {
  value = aws_instance.cloudops.public_ip
}

output "public_dns" {
  value = aws_instance.cloudops.public_dns
}

output "ssh_command" {
  value = "ssh -i ~/.ssh/vockey.pem ubuntu@${aws_instance.cloudops.public_ip}"
}
