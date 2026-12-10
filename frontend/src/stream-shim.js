// Shim core 'stream' untuk browser. readable-stream@1.x (via cbor) dan
// kelas cbor (extends stream.Transform dst) membutuhkannya saat load;
// alias ke readable-stream/readable.js membuat require sirkular dan bundle
// mati ("Object prototype may only be an Object or null: undefined").
// Streaming sungguhan tidak dipakai VestPay (encode/decode sinkron saja).
const { EventEmitter } = require("./events-shim.js");

class Stream extends EventEmitter {
  pipe(dest) {
    this.on("data", chunk => dest.write(chunk));
    this.on("end", () => dest.end && dest.end());
    return dest;
  }
}
class Readable extends Stream {
  constructor() { super(); this.readable = true; }
  read() { return null; }
  push(chunk) { if (chunk === null) this.emit("end"); else this.emit("data", chunk); return true; }
}
class Writable extends Stream {
  constructor() { super(); this.writable = true; }
  write(chunk, enc, cb) {
    if (typeof enc === "function") cb = enc;
    if (this._write) this._write(chunk, typeof enc === "string" ? enc : "utf8", () => {});
    if (cb) cb();
    return true;
  }
  end(chunk, enc, cb) {
    if (chunk && typeof chunk !== "function") this.write(chunk);
    this.emit("finish"); this.emit("end");
    const done = typeof chunk === "function" ? chunk : typeof enc === "function" ? enc : cb;
    if (done) done();
  }
}
class Duplex extends Writable { constructor() { super(); this.readable = true; } read() { return null; } push(c) { if (c === null) this.emit("end"); else this.emit("data", c); return true; } }
class Transform extends Duplex {
  _transform(chunk, enc, cb) { cb(null, chunk); }
  write(chunk, enc, cb) {
    if (typeof enc === "function") cb = enc;
    this._transform(chunk, typeof enc === "string" ? enc : "utf8", (err, data) => {
      if (!err && data != null) this.emit("data", data);
    });
    if (cb) cb();
    return true;
  }
}
class PassThrough extends Transform {}

Stream.Stream = Stream;
Stream.Readable = Readable;
Stream.Writable = Writable;
Stream.Duplex = Duplex;
Stream.Transform = Transform;
Stream.PassThrough = PassThrough;

module.exports = Stream;
