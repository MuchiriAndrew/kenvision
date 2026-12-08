export default defineEventHandler(async (event) => {
  const { headers } = await requirePayloadSession(event);
  const id = getRouterParam(event, "id");
  if (!id || !/^\d+$/.test(id))
    throw createError({ statusCode: 400, statusMessage: "Invalid file." });
  try {
    const response = await $fetch.raw<ArrayBuffer>(
      `${payloadOrigin(event)}/api/files/${id}/download`,
      {
        headers,
        responseType: "arrayBuffer",
      },
    );
    setHeader(event, "Cache-Control", "private, no-store");
    setHeader(event, "X-Content-Type-Options", "nosniff");
    setHeader(
      event,
      "Content-Type",
      response.headers.get("content-type") || "application/octet-stream",
    );
    setHeader(
      event,
      "Content-Disposition",
      response.headers.get("content-disposition") || "attachment",
    );
    return response._data;
  } catch (error: any) {
    throw createError({
      statusCode: [401, 403, 404].includes(error?.statusCode)
        ? error.statusCode
        : 502,
      statusMessage: "This file is not available to your account.",
    });
  }
});
