import { DirectoryPage, directoryMetadata } from "@/components/directory/DirectoryPage";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Params) {
  const [{ path }, query] = await Promise.all([params, searchParams]);
  return directoryMetadata({ locale: "en", segments: path, searchParams: query });
}

export default async function Directory({ params, searchParams }: Params) {
  const [{ path }, query] = await Promise.all([params, searchParams]);
  return <DirectoryPage locale="en" segments={path} searchParams={query} />;
}
