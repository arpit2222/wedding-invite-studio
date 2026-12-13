import { handle } from "@/lib/api";
import { isAdminRequest, unauthorized } from "@/lib/auth";
import { createWedding, listWeddings } from "@/lib/weddings";

export async function GET(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  return handle(async () => Response.json({ weddings: await listWeddings() }));
}

export async function POST(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  return handle(async () => {
    const body = await req.json();
    const w = await createWedding(body);
    return Response.json({ wedding: w }, { status: 201 });
  });
}
