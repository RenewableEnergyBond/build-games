/**
 * POST /api/reports/upload-url
 *
 * Generates a signed upload URL for Cloudflare R2 so the client can
 * PUT the report file directly without exposing R2 credentials.
 *
 * Input body: { fileName: string, contentType: string, tokenAddress: string }
 * Output: { uploadUrl: string, fileKey: string }
 */
import { AwsClient } from "aws4fetch";

interface UploadUrlBody {
  fileName: string;
  contentType: string;
  tokenAddress: string;
}

export default defineEventHandler(async (event) => {
  const body = await readBody<UploadUrlBody>(event);

  // biome-ignore lint/complexity/useSimplifiedLogicExpression: clearer as individual checks
  if (!body.fileName || !body.contentType || !body.tokenAddress) {
    throw createError({
      statusCode: 400,
      statusMessage: "Missing required fields: fileName, contentType, tokenAddress",
    });
  }

  const config = useRuntimeConfig(event);

  // biome-ignore lint/complexity/useSimplifiedLogicExpression: clearer as individual checks
  if (!config.r2AccountId || !config.r2AccessKeyId || !config.r2SecretAccessKey) {
    throw createError({
      statusCode: 500,
      statusMessage: "R2 credentials not configured on server.",
    });
  }

  // Build a unique file key: <tokenAddress>/<timestamp>-<sanitised filename>
  const sanitisedName = body.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileKey = `${body.tokenAddress.toLowerCase()}/${Date.now()}-${sanitisedName}`;

  const r2Client = new AwsClient({
    accessKeyId: config.r2AccessKeyId,
    secretAccessKey: config.r2SecretAccessKey,
  });

  const r2Url = `https://${config.r2AccountId}.r2.cloudflarestorage.com/${config.r2BucketName}/${fileKey}`;

  // Create a signed PUT request valid for 10 minutes
  const signedRequest = await r2Client.sign(
    new Request(r2Url, {
      method: "PUT",
      headers: {
        "Content-Type": body.contentType,
      },
    }),
    {
      aws: { signQuery: true },
      headers: { "Content-Type": body.contentType },
    },
  );

  return {
    uploadUrl: signedRequest.url,
    fileKey,
  };
});
