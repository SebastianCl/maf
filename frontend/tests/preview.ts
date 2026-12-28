import { preview } from "vite";
export default async function startPreview() {
  const server = await preview({
    configFile: false,
    preview: { host: "127.0.0.1", port: 0 },
  });
  process.env.PLAYWRIGHT_TEST_BASE_URL = server.resolvedUrls!.local[0];
  return () => server.close();
}
