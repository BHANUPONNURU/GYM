# PulseFit Gym Membership Management System

PulseFit is a Spring Boot microservice application with a React frontend for authentication, member management, subscriptions, attendance, and smart member engagement.

## Required runtime configuration

Production credentials are intentionally not committed. Set these environment variables before starting the backend:

```powershell
$env:DB_PASSWORD = '<postgres-password>'
$env:JWT_SECRET = '<at-least-32-character-secret>'
```

`JWT_SECRET` must have the same value for Auth Service and API Gateway. PostgreSQL must expose `fitness_platform_db` on `localhost:5432`; services retain their existing ports.

The local Docker `.env` file is ignored by Git. If `postgres-data` already exists, set `DB_PASSWORD` to the password that was used when that volume was first initialized; changing the value in `.env` does not change an existing PostgreSQL volume password. Do not run `docker compose down -v` unless you intentionally want to delete the database volume.

## Verification commands

## Local startup order

Start PostgreSQL, then start the Eureka server, microservices, and API Gateway from the project root:

```powershell
cd D:\SOA\GYM
.\start-services.ps1
```

Wait until the script reports that the API Gateway is up on port `8000`. In a second terminal start the frontend:

```powershell
cd D:\SOA\GYM\Frontend
npm run dev
```

The frontend proxy sends `/api/*` requests to `http://localhost:8000`. If the backend is not running, login cannot succeed and the UI will report that the backend is unavailable.

## Render deployment

The repository includes `render.yaml` for a full Render Blueprint deployment. Connect this repository in Render, choose **Blueprint**, and apply the Blueprint. It creates a Render Postgres database, private Eureka/backend services, a private API Gateway, and the public frontend. Render private services require a paid plan; keep all service secrets in Render and never commit `.env`.

Run backend unit/context tests from each service directory:

```powershell
$env:MAVEN_USER_HOME = 'D:\SOA\GYM\.m2'
.\mvnw.cmd test
```

The backend test profiles use isolated in-memory H2 databases. They do not modify PostgreSQL data.

Run frontend checks:

```powershell
cd Frontend
npm run test:unit
npm run build
npm run lint
```

The frontend lint command currently reports non-blocking warnings in legacy components; the build and unit tests must pass.

## Docker Compose deployment

From the repository root (`D:\SOA\GYM`), copy `.env.example` to `.env` and replace the placeholder values. Then run:

```powershell
docker compose build
docker compose up -d
docker ps
docker compose logs -f
docker compose logs auth-service
docker compose down
docker compose up -d --build
```

The frontend is published at `http://localhost:3000`. PostgreSQL and the internal Spring services are only available on the private Compose network; PostgreSQL data is persisted in the `postgres-data` named volume.

## AWS and Terraform deployment

From the repository root, authenticate with AWS using an approved local profile or IAM Identity Center. Do not paste access keys into chat or commit them.

```powershell
Copy-Item terraform/terraform.tfvars.example terraform/terraform.tfvars
# Edit terraform/terraform.tfvars: AWS region, existing EC2 key pair,
# your SSH CIDR, repository URL, database password, and JWT secret.
Set-Location terraform
terraform init
terraform fmt -check
terraform validate
terraform plan -out pulsefit.tfplan
terraform apply pulsefit.tfplan
terraform output api_gateway_url
terraform output frontend_url
```

Terraform provisions a VPC, public EC2 subnet, private RDS subnets, encrypted private PostgreSQL RDS, security groups, an EC2 IAM role restricted to the application secret, and the Docker host. EC2 cloud-init clones the configured repository, retrieves secrets from Secrets Manager, and starts `compose.yaml` with `compose.cloud.yaml`, which points the services at RDS instead of the local PostgreSQL container.

For production, use an encrypted remote Terraform backend (S3 with state locking) before applying. The local `terraform.tfvars`, `.tfstate`, and `.terraform` directories are ignored by Git.

## AWS EC2 handoff

For EC2, install Docker Engine and the Compose plugin, copy the repository and a production `.env` file to the instance, then run the same `docker compose up -d --build` command from the repository root. Restrict the EC2 security group to the frontend port (normally 3000 or an HTTPS reverse-proxy port). Do not open PostgreSQL, Eureka, or internal service ports publicly. Terraform should provision the VPC/subnet/security group/instance and inject secrets through a protected mechanism such as AWS Secrets Manager or SSM Parameter Store rather than committing them to Terraform state or `.env`.
