import { cp, mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "dist");
const destination = path.join(root, "public");

await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true });
