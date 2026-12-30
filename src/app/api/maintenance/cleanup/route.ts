import { connection } from "next/server";
import { handle } from "@/lib/api";
import { sweepFaceData } from "@/lib/cleanup";
import { services } from "@/lib/services";

/** Call daily from a scheduler, so expired face data goes even when nobody visits. Only deletes what is already due. */
export async function GET() {
  await connection();
  return handle(async () => {
    const ok = await sweepFaceData(await services());
    return Response.json({ ok }, { status: ok ? 200 : 500 });
  });
}
