// esbuild --inject: menyediakan global Node (process/Buffer) yang dirujuk
// bebas oleh dependensi MeshJS di browser. Tanpa ini bundle mati di load
// dengan "ReferenceError: process is not defined" sebelum UI ter-render.
import { Buffer } from "buffer";
import process from "process";

export { Buffer, process };
