resource "terraform_data" "terraform_state_bucket" {
  triggers_replace = [
    var.state_bucket_name,
    var.aws_region,
    filesha256("${path.module}/create-state-bucket.sh"),
  ]

  provisioner "local-exec" {
    command     = "bash ${path.module}/create-state-bucket.sh ${var.state_bucket_name} ${var.aws_region}"
    interpreter = ["/bin/bash", "-c"]
  }
}
