#!/bin/bash
set -eux

apt-get update
apt-get install -y docker.io git
systemctl enable --now docker

git clone --depth 1 https://github.com/MedMassous/cloudops-manager.git /opt/cloudops-manager

cd /opt/cloudops-manager/frontend

docker build -t cloudops-frontend .
docker run -d \
  --restart always \
  --name cloudops-frontend \
  -p 3000:3000 \
  cloudops-frontend
