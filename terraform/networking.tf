locals {
  common_tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "Terraform"
  }

  subnet_config = {
    public_a   = { cidr = "10.0.1.0/24", az = var.availability_zones[0] }
    public_b   = { cidr = "10.0.2.0/24", az = var.availability_zones[1] }
    frontend_a = { cidr = "10.0.11.0/24", az = var.availability_zones[0] }
    frontend_b = { cidr = "10.0.12.0/24", az = var.availability_zones[1] }
    backend_a  = { cidr = "10.0.21.0/24", az = var.availability_zones[0] }
    backend_b  = { cidr = "10.0.22.0/24", az = var.availability_zones[1] }
    database_a = { cidr = "10.0.31.0/24", az = var.availability_zones[0] }
    database_b = { cidr = "10.0.32.0/24", az = var.availability_zones[1] }
  }
}

resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-vpc"
  })
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-igw"
  })
}

resource "aws_subnet" "main" {
  for_each = local.subnet_config

  vpc_id                  = aws_vpc.main.id
  cidr_block              = each.value.cidr
  availability_zone       = each.value.az
  map_public_ip_on_launch = startswith(each.key, "public")

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-${replace(each.key, "_", "-")}"
    Tier = split("_", each.key)[0]
  })
}

resource "aws_eip" "nat" {
  domain = "vpc"

  tags = local.common_tags
}

resource "aws_nat_gateway" "main" {
  allocation_id = aws_eip.nat.id
  subnet_id     = aws_subnet.main["public_a"].id

  depends_on = [aws_internet_gateway.main]

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-nat"
  })
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-public-rt"
  })
}

resource "aws_route_table_association" "public" {
  for_each = toset(["public_a", "public_b"])

  subnet_id      = aws_subnet.main[each.key].id
  route_table_id = aws_route_table.public.id
}

resource "aws_route_table" "private" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.main.id
  }

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-private-rt"
  })
}

resource "aws_route_table_association" "application" {
  for_each = toset([
    "frontend_a", "frontend_b",
    "backend_a", "backend_b"
  ])

  subnet_id      = aws_subnet.main[each.key].id
  route_table_id = aws_route_table.private.id
}

resource "aws_route_table" "database" {
  vpc_id = aws_vpc.main.id

  tags = merge(local.common_tags, {
    Name = "${var.project_name}-database-rt"
  })
}

resource "aws_route_table_association" "database" {
  for_each = toset(["database_a", "database_b"])

  subnet_id      = aws_subnet.main[each.key].id
  route_table_id = aws_route_table.database.id
}
