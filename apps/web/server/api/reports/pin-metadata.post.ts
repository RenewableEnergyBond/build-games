/**
 * POST /api/reports/pin-metadata
 *
 * Pins report metadata JSON to Pinata IPFS and returns the CID.
 * The CID is used as the metadataURI in the on-chain anchor.
 *
 * Input body: ReportMetadata (name, reportType, tokenAddress, reportingPeriod, anchorDate, docHash, fileKey)
 * Output: { cid: string, metadataURI: string }
 */

interface PinMetadataBody {
  name: string;
  reportType: string;
  tokenAddress: string;
  reportingPeriod: string;
  anchorDate: string;
  docHash: string;
  fileKey: string;
}

export default defineEventHandler(async (event) => {
  const body = await readBody<PinMetadataBody>(event);

  if (
    !body.name ||
    !body.reportType ||
    !body.tokenAddress ||
    !body.reportingPeriod ||
    !body.docHash
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: "Missing required metadata fields.",
    });
  }

  const config = useRuntimeConfig(event);

  if (!config.pinataJwt) {
    throw createError({
      statusCode: 500,
      statusMessage: "Pinata JWT not configured on server.",
    });
  }

  const metadata = {
    name: body.name,
    reportType: body.reportType,
    tokenAddress: body.tokenAddress,
    reportingPeriod: body.reportingPeriod,
    anchorDate: body.anchorDate,
    docHash: body.docHash,
    fileKey: body.fileKey,
  };

  // Pin JSON to Pinata via their API
  const pinataResponse = await $fetch<{ IpfsHash: string }>(
    "https://api.pinata.cloud/pinning/pinJSONToIPFS",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.pinataJwt}`,
      },
      body: {
        pinataContent: metadata,
        pinataMetadata: {
          name: `rebond-report-${body.tokenAddress.slice(0, 10)}-${Date.now()}`,
        },
      },
    },
  );

  const cid = pinataResponse.IpfsHash;

  return {
    cid,
    metadataURI: `ipfs://${cid}`,
  };
});
