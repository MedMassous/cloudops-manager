#!/usr/bin/env bash
set -euo pipefail

BUCKET_NAME="${1:?Usage: create-state-bucket.sh BUCKET_NAME AWS_REGION}"
AWS_REGION="${2:?Usage: create-state-bucket.sh BUCKET_NAME AWS_REGION}"

command -v aws >/dev/null 2>&1 || {
  echo "AWS CLI is required. Install it and configure Learner Lab credentials first." >&2
  exit 1
}

echo "Creating S3 bucket: ${BUCKET_NAME} in ${AWS_REGION}"

if [[ "${AWS_REGION}" == "us-east-1" ]]; then
  CREATE_OUTPUT=$(aws s3api create-bucket --bucket "${BUCKET_NAME}" --region "${AWS_REGION}" 2>&1) || {
    if [[ "${CREATE_OUTPUT}" != *"BucketAlreadyOwnedByYou"* ]]; then
      echo "${CREATE_OUTPUT}" >&2
      exit 1
    fi
    echo "Bucket already belongs to this AWS account; continuing."
  }
else
  CREATE_OUTPUT=$(aws s3api create-bucket \
    --bucket "${BUCKET_NAME}" \
    --region "${AWS_REGION}" \
    --create-bucket-configuration "LocationConstraint=${AWS_REGION}" 2>&1) || {
    if [[ "${CREATE_OUTPUT}" != *"BucketAlreadyOwnedByYou"* ]]; then
      echo "${CREATE_OUTPUT}" >&2
      exit 1
    fi
    echo "Bucket already belongs to this AWS account; continuing."
  }
fi

aws s3api put-bucket-versioning \
  --bucket "${BUCKET_NAME}" \
  --versioning-configuration Status=Enabled \
  --region "${AWS_REGION}"

aws s3api put-bucket-encryption \
  --bucket "${BUCKET_NAME}" \
  --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}' \
  --region "${AWS_REGION}"

aws s3api put-public-access-block \
  --bucket "${BUCKET_NAME}" \
  --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true \
  --region "${AWS_REGION}"

aws s3api put-bucket-ownership-controls \
  --bucket "${BUCKET_NAME}" \
  --ownership-controls 'Rules=[{ObjectOwnership=BucketOwnerEnforced}]' \
  --region "${AWS_REGION}"

POLICY_FILE=$(mktemp)
trap 'rm -f "${POLICY_FILE}"' EXIT

cat > "${POLICY_FILE}" <<POLICY
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyInsecureTransport",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": [
        "arn:aws:s3:::${BUCKET_NAME}",
        "arn:aws:s3:::${BUCKET_NAME}/*"
      ],
      "Condition": {
        "Bool": {
          "aws:SecureTransport": "false"
        }
      }
    }
  ]
}
POLICY

aws s3api put-bucket-policy \
  --bucket "${BUCKET_NAME}" \
  --policy "file://${POLICY_FILE}" \
  --region "${AWS_REGION}"

echo "S3 state bucket is ready: ${BUCKET_NAME}"
