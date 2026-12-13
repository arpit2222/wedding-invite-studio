import "server-only";
import { UserError } from "./weddings";

/** Turns thrown errors into JSON responses; UserError messages are safe to show. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export const notFound = () => Response.json({ error: "Not found" }, { status: 404 });
