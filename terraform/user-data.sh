#!/bin/bash
set -Eeuo pipefail

exec > /var/log/user-data.log 2>&1

REPO_URL="https://github.com/MedMassous/cloudops-manager.git"
BRANCH="main"
APP_DIR="/home/ubuntu/cloudops-manager"

apt-get update
apt-get install -y ca-certificates curl git openssl

install -m 0755 -d /etc/apt/keyrings
curl -fsSL "https://download.docker.com/linux/ubuntu/gpg" -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

. /etc/os-release
ARCH="$(dpkg --print-architecture)"
echo "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${UBUNTU_CODENAME:-$VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list

apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

systemctl enable --now docker
usermod -aG docker ubuntu

git clone --branch "$BRANCH" --single-branch "$REPO_URL" "$APP_DIR"

POSTGRES_PASSWORD="$(openssl rand -hex 32)"
JWT_SECRET="$(openssl rand -hex 64)"
ADMIN_PASSWORD="$(openssl rand -hex 24)"

TOKEN="$(curl -fsS -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")"
EC2_IP="$(curl -fsS "http://169.254.169.254/latest/meta-data/public-ipv4" -H "X-aws-ec2-metadata-token: $TOKEN")"

cat > "$APP_DIR/.env" <<EOF
POSTGRES_DB=cloudops_manager
POSTGRES_USER=cloudops
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=8h
ADMIN_EMAIL=admin@cloudops.local
ADMIN_PASSWORD=${ADMIN_PASSWORD}
FRONTEND_URL=http://${EC2_IP}
EOF

chmod 600 "$APP_DIR/.env"
chown ubuntu:ubuntu "$APP_DIR/.env"

cd "$APP_DIR"
docker compose --env-file .env -f docker-compose.prod.yml config --quiet
docker compose --env-file .env -f docker-compose.prod.yml up -d --build

for i in $(seq 1 60); do
    if curl -fsS "http://localhost/api/health"; then
        echo "CloudOps Manager deployed successfully!"
        exit 0
    fi
    sleep 10
done

echo "Deployment health check failed"
docker compose --env-file .env -f docker-compose.prod.yml logs --no-color
exit 1
