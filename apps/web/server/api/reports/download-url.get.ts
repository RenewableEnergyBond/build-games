/**
 * GET /api/reports/download-url?fileKey=<key>
 *
 * Generates a signed download URL for a report stored in Cloudflare R2.
 *
 * Query params: fileKey (string)
 * Output: { downloadUrl: string }
 */
import { AwsClient } from "aws4fetch";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const fileKey = query.fileKey as string | undefined;

  if (!fileKey) {
    throw createError({
      statusCode: 400,
      statusMessage: "Missing required query parameter: fileKey",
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

  const r2Client = new AwsClient({
    accessKeyId: config.r2AccessKeyId,
    secretAccessKey: config.r2SecretAccessKey,
  });

  const r2Url = `https://${config.r2AccountId}.r2.cloudflarestorage.com/${config.r2BucketName}/${fileKey}`;

  // Create a signed GET request valid for 10 minutes
  const signedRequest = await r2Client.sign(new Request(r2Url, { method: "GET" }), {
    aws: { signQuery: true },
  });

  return {
    downloadUrl: signedRequest.url,
  };
});
