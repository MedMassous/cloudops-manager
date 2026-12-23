
resource "aws_launch_template" "backend" {
  name_prefix   = "${var.project_name}-backend-"
  image_id      = var.ami_id
  instance_type = var.instance_type

  iam_instance_profile {
    name = var.instance_profile_name
  }

  vpc_security_group_ids = [aws_security_group.backend.id]

  user_data = base64encode(templatefile(
    "${path.module}/user-data/backend.sh",
    {
      db_host        = aws_db_instance.main.address
      db_username    = var.db_username
      db_password    = var.db_password
      db_name        = "cloudops_manager"
      admin_email    = var.admin_email
      admin_password = var.admin_password
    }
  ))

  tag_specifications {
    resource_type = "instance"

    tags = merge(local.common_tags, {
      Name = "${var.project_name}-backend"
      Tier = "backend"
    })
  }
}

resource "aws_autoscaling_group" "backend" {
  name             = "${var.project_name}-backend-asg"
  min_size         = 1
  max_size         = 2
  desired_capacity = 1
  vpc_zone_identifier = [
    aws_subnet.main["backend_a"].id,
    aws_subnet.main["backend_b"].id
  ]

  target_group_arns = [aws_lb_target_group.backend.arn]

  launch_template {
    id      = aws_launch_template.backend.id
    version = "$Latest"
  }

  health_check_type         = "ELB"
  health_check_grace_period = 600

  tag {
    key                 = "Name"
    value               = "${var.project_name}-backend"
    propagate_at_launch = true
  }

  depends_on = [aws_db_instance.main]
}

