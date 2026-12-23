#!/bin/bash
set -eux

apt-get update
apt-get install -y docker.io git
systemctl enable --now docker

git clone --depth 1 https://github.com/MedMassous/cloudops-manager.git /opt/cloudops-manager

cd /opt/cloudops-manager/backend

docker build -t cloudops-backend .

docker run -d \
  --restart always \
  --name cloudops-backend \
  -p 3001:3001 \
  -e NODE_ENV=production \
  -e PORT=3001 \
  -e FRONTEND_URL="*" \
  -e DATABASE_URL="postgresql://${db_username}:${db_password}@${db_host}:5432/${db_name}?schema=public" \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -e ADMIN_EMAIL="${admin_email}" \
  -e ADMIN_PASSWORD="${admin_password}" \
  cloudops-backend
