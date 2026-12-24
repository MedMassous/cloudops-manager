#!/bin/bash
set -Eeuo pipefail

exec > >(tee /var/log/user-data.log) 2>&1

export DEBIAN_FRONTEND=noninteractive

# Add swap space to prevent OOM during NestJS/Prisma Docker build on smaller instances.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Wait for outbound connectivity through the NAT Gateway before installing packages.
for i in $(seq 1 30); do
  if curl -fsS --connect-timeout 5 https://deb.debian.org >/dev/null 2>&1 || \
     curl -fsS --connect-timeout 5 http://archive.ubuntu.com/ubuntu/ >/dev/null 2>&1; then
    break
  fi
  echo "Waiting for NAT Gateway outbound connectivity ($i/30)..."
  sleep 10
done

apt-get update -y
apt-get install -y ca-certificates curl docker.io git
systemctl enable --now docker

rm -rf /opt/cloudops-manager
git clone --branch "${git_branch}" --single-branch --depth 1 "${git_repo_url}" /opt/cloudops-manager

cd /opt/cloudops-manager/backend

docker build -t cloudops-backend .

docker rm -f cloudops-backend >/dev/null 2>&1 || true
docker run -d \
  --restart always \
  --name cloudops-backend \
  -p 3001:3001 \
  -e NODE_ENV=production \
  -e PORT=3001 \
  -e FRONTEND_URL="${frontend_url}" \
  -e DATABASE_URL="postgresql://${db_username}:${db_password}@${db_host}:5432/${db_name}?schema=public&sslmode=require" \
  -e JWT_SECRET="${jwt_secret}" \
  -e JWT_EXPIRES_IN="8h" \
  -e ADMIN_EMAIL="${admin_email}" \
  -e ADMIN_PASSWORD="${admin_password}" \
  cloudops-backend

# Wait for Prisma migrations, seed, and NestJS HTTP startup.
for i in $(seq 1 40); do
  if curl -fsS http://localhost:3001/api/health >/dev/null 2>&1; then
    echo "CloudOps backend is healthy on port 3001."
    exit 0
  fi
  sleep 5
done

echo "Backend health check failed:"
docker logs cloudops-backend || true
exit 1
