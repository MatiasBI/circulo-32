import { Tracker } from "@/components/tracker";
export default async function PodPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <Tracker token={token} />;
}
