variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "pulsefit"
}

variable "environment" {
  type    = string
  default = "prod"
}

variable "vpc_cidr" {
  type    = string
  default = "10.42.0.0/16"
}

variable "ec2_public_subnet_cidr" {
  type    = string
  default = "10.42.1.0/24"
}

variable "database_private_subnet_cidrs" {
  type    = list(string)
  default = ["10.42.11.0/24", "10.42.12.0/24"]
}

variable "availability_zones" {
  type    = list(string)
  default = []
}

variable "admin_cidr" {
  description = "CIDR allowed to SSH, ideally a fixed /32."
  type        = string
}

variable "key_name" {
  description = "Existing EC2 key pair name."
  type        = string
}

variable "instance_type" {
  type    = string
  default = "t3.small"
}

variable "db_instance_class" {
  type    = string
  default = "db.t3.micro"
}

variable "db_name" {
  type    = string
  default = "fitness_platform_db"
}

variable "db_username" {
  type    = string
  default = "pulsefit"
}

variable "db_password" {
  description = "RDS master password."
  type        = string
  sensitive   = true
}

variable "jwt_secret" {
  description = "JWT signing secret, minimum 32 characters."
  type        = string
  sensitive   = true
  validation {
    condition     = length(var.jwt_secret) >= 32
    error_message = "jwt_secret must contain at least 32 characters."
  }
}

variable "repository_url" {
  description = "Public repository cloned onto EC2."
  type        = string
}

variable "repository_branch" {
  type    = string
  default = "main"
}

variable "deletion_protection" {
  type    = bool
  default = true
}

variable "skip_final_snapshot" {
  type    = bool
  default = false
}
