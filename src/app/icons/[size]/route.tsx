import { appIcon } from "@/lib/icon";

export async function GET(_: Request, { params }: RouteContext<"/icons/[size]">) {
  const size = Number((await params).size);
  return [192, 512].includes(size) ? appIcon(size) : new Response("Not found", { status: 404 });
}
