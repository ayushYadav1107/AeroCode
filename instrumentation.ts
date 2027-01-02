import type { Instrumentation } from "next";

/** One line of JSON per server error, so the host's log search can filter on any field. */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const { message, digest, stack } = error as Error & { digest?: string };
  console.error(
    JSON.stringify({
      level: "error",
      message,
      digest,
      method: request.method,
      // Without the query, which can hold personal data.
      path: request.path.split("?")[0],
      route: context.routePath,
      kind: context.routeType,
      stack,
    }),
  );
};
