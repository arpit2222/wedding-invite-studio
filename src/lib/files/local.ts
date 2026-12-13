import { promises as fs } from "fs";
import path from "path";
import { safeKey, type FileStorage } from "./types";

export class LocalFiles implements FileStorage {
  readonly name = "local" as const;
  constructor(private root: string) {}

  private p(key: string) {
    return path.join(this.root, safeKey(key));
  }

  async put(key: string, body: Buffer, contentType: string) {
    const file = this.p(key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body);
    await fs.writeFile(`${file}.type`, contentType);
  }

  async get(key: string) {
    const file = this.p(key);
    try {
      const [body, contentType] = await Promise.all([
        fs.readFile(file),
        fs.readFile(`${file}.type`, "utf8").catch(() => "application/octet-stream"),
      ]);
      return { body, contentType };
    } catch {
      return null;
    }
  }

  async remove(key: string) {
    const file = this.p(key);
    await Promise.all([fs.rm(file, { force: true }), fs.rm(`${file}.type`, { force: true })]);
  }
}
