#!/bin/bash
set -Eeuo pipefail

exec > >(tee /var/log/user-data.log) 2>&1

export DEBIAN_FRONTEND=noninteractive

# Add swap space to prevent OOM during Next.js Docker build on smaller instances.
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

cd /opt/cloudops-manager/frontend

# Use empty NEXT_PUBLIC_API_URL so browser API calls route through the same ALB origin.
docker build --build-arg NEXT_PUBLIC_API_URL="" -t cloudops-frontend .

docker rm -f cloudops-frontend >/dev/null 2>&1 || true
docker run -d \
  --restart always \
  --name cloudops-frontend \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e NEXT_PUBLIC_API_URL="" \
  cloudops-frontend

for i in $(seq 1 30); do
  if curl -fsS http://localhost:3000 >/dev/null 2>&1; then
    echo "CloudOps frontend is healthy on port 3000."
    exit 0
  fi
  sleep 5
done

echo "Frontend health check failed:"
docker logs cloudops-frontend || true
exit 1
