#!/bin/bash
set -Eeuo pipefail

exec > /var/log/cloudops-user-data.log 2>&1

AWS_REGION="${aws_region}"
PARAMETER_PREFIX="${parameter_prefix}"
REPOSITORY_URL="${repository_url}"
REPOSITORY_BRANCH="${repository_branch}"
APP_DIR="/opt/cloudops-manager"

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git unzip

# Install AWS CLI v2 from the official AWS installer.
case "$(dpkg --print-architecture)" in
  amd64) AWS_CLI_ARCH="x86_64" ;;
  arm64) AWS_CLI_ARCH="aarch64" ;;
  *) echo "Unsupported architecture: $(dpkg --print-architecture)"; exit 1 ;;
esac
curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-$${AWS_CLI_ARCH}.zip" -o /tmp/awscliv2.zip
unzip -q /tmp/awscliv2.zip -d /tmp
/tmp/aws/install
rm -rf /tmp/aws /tmp/awscliv2.zip
aws --version

install -m 0755 -d /etc/apt/keyrings
curl -fsSL "https://download.docker.com/linux/ubuntu/gpg" -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

. /etc/os-release
ARCH="$(dpkg --print-architecture)"
CODENAME="$VERSION_CODENAME"
if [ -n "$UBUNTU_CODENAME" ]; then
  CODENAME="$UBUNTU_CODENAME"
fi
echo "deb [arch=$ARCH signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $CODENAME stable" > /etc/apt/sources.list.d/docker.list

apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker

get_parameter() {
  aws ssm get-parameter \
    --name "$PARAMETER_PREFIX/$1" \
    --with-decryption \
    --query 'Parameter.Value' \
    --output text \
    --region "$AWS_REGION"
}

DATABASE_URL="$(get_parameter DATABASE_URL)"
JWT_SECRET="$(get_parameter JWT_SECRET)"
ADMIN_EMAIL="$(get_parameter ADMIN_EMAIL)"
ADMIN_PASSWORD="$(get_parameter ADMIN_PASSWORD)"

install -d -m 0755 "$APP_DIR"
git clone --branch "$REPOSITORY_BRANCH" --single-branch "$REPOSITORY_URL" "$APP_DIR"

cat > "$APP_DIR/.env" <<EOF
DATABASE_URL=$DATABASE_URL
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=8h
ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD=$ADMIN_PASSWORD
FRONTEND_URL=*
EOF
chmod 600 "$APP_DIR/.env"

cd "$APP_DIR"
docker compose --env-file .env -f docker-compose.aws.yml config --quiet
docker compose --env-file .env -f docker-compose.aws.yml up -d --build

for attempt in $(seq 1 90); do
  if curl -fsS http://localhost/api/health; then
    echo "CloudOps Manager is healthy."
    exit 0
  fi
  sleep 10
done

echo "CloudOps Manager failed its startup health check."
docker compose --env-file .env -f docker-compose.aws.yml logs --no-color
exit 1
