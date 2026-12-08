import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv } from "@/core/config/env";
import { AppError } from "@/core/errors/app-error";

export function sanitizeStorageFileName(fileName: string): string {
  const cleaned = fileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_");
  if (!cleaned) {
    throw new AppError("VALIDATION_ERROR", "Nome de arquivo invalido.");
  }
  return cleaned.slice(0, 120);
}

export function buildOrganizationStorageKey(params: {
  organizationId: string;
  entityType: string;
  entityId: string;
  fileName: string;
}): string {
  const safeName = sanitizeStorageFileName(params.fileName);
  const safeType = params.entityType.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeId = params.entityId.replace(/[^a-zA-Z0-9_-]/g, "");
  const uniquePrefix = crypto.randomUUID().slice(0, 8);
  return `org/${params.organizationId}/${safeType}/${safeId}/${uniquePrefix}_${safeName}`;
}

function createR2Client(): { client: S3Client; bucket: string } {
  const env = getServerEnv();
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
  return { client, bucket: env.R2_BUCKET_NAME };
}

export async function createPresignedUploadUrl(params: {
  storageKey: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucket } = createR2Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.storageKey,
    ContentType: params.contentType,
  });
  return getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 300,
  });
}

export async function createPresignedDownloadUrl(params: {
  storageKey: string;
  organizationId: string;
  expiresInSeconds?: number;
}): Promise<string> {
  if (!params.storageKey.startsWith(`org/${params.organizationId}/`)) {
    throw new AppError(
      "FORBIDDEN",
      "Chave de arquivo nao pertence a organizacao ativa.",
    );
  }
  const { client, bucket } = createR2Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: params.storageKey,
  });
  return getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 180,
  });
}
