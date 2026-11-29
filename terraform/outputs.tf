output "ec2_public_ip" {
  value       = aws_instance.app.public_ip
  description = "Public IP of the Docker host."
}

output "api_gateway_url" {
  value       = "http://${aws_instance.app.public_ip}:8000"
  description = "Public API Gateway URL."
}

output "frontend_url" {
  value       = "http://${aws_instance.app.public_ip}:3000"
  description = "Public frontend URL."
}

output "rds_endpoint" {
  value       = aws_db_instance.postgres.address
  description = "Private RDS endpoint."
}
