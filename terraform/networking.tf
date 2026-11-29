data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  selected_azs = length(var.availability_zones) > 0 ? var.availability_zones : slice(data.aws_availability_zones.available.names, 0, 2)
}

resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
}

resource "aws_subnet" "ec2_public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = var.ec2_public_subnet_cidr
  availability_zone       = local.selected_azs[0]
  map_public_ip_on_launch = true
}

resource "aws_subnet" "database_private" {
  count             = length(var.database_private_subnet_cidrs)
  vpc_id            = aws_vpc.main.id
  cidr_block        = var.database_private_subnet_cidrs[count.index]
  availability_zone = local.selected_azs[count.index]
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
}

resource "aws_route_table_association" "ec2_public" {
  subnet_id      = aws_subnet.ec2_public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_db_subnet_group" "main" {
  name       = "${local.name_prefix}-db"
  subnet_ids = aws_subnet.database_private[*].id
}
