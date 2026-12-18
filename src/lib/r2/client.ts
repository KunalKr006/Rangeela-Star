import { S3Client } from "@aws-sdk/client-s3"

export interface R2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  publicUrl: string
  endpoint: string
}

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const bucketName = process.env.R2_BUCKET_NAME?.trim()
  const rawPublicUrl = process.env.R2_PUBLIC_URL?.trim()

  if (
    !accountId ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucketName ||
    !rawPublicUrl
  ) {
    return null
  }

  if (
    accountId.includes("your-r2-account-id") ||
    accessKeyId.includes("your-r2-access-key") ||
    secretAccessKey.includes("your-r2-secret-key")
  ) {
    return null
  }

  const publicUrl = rawPublicUrl.replace(/\/+$/, "")
  const endpoint =
    process.env.R2_ENDPOINT?.trim().replace(/\/+$/, "") ||
    `https://${accountId}.r2.cloudflarestorage.com`

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
    endpoint,
  }
}

export function createR2Client(config: R2Config): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  })
}
