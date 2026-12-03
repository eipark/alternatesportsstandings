import { describe, expect, it } from "vitest";
import { cardTail, parseCardTail } from "@/lib/cardUrl";

const q = (s = "") => new URLSearchParams(s);

describe("card URLs", () => {
  it("round-trips format, download and version through the path", () => {
    const segs = ["team", "nyr", ...cardTail("post", true, "abc1234.20261203").split("/")];
    expect(segs).toEqual(["team", "nyr", "v-abc1234.20261203", "post-dl.png"]);
    expect(parseCardTail(segs, q())).toEqual({ rest: ["team", "nyr"], format: "post", download: true });
  });
  it("keeps old query-string URLs working", () => {
    expect(parseCardTail(["metropolitan"], q("format=story&download=1"))).toEqual({ rest: ["metropolitan"], format: "story", download: true });
  });
  it("leaves view segments alone when there is no tail", () => {
    expect(parseCardTail(["verdict"], q())).toEqual({ rest: ["verdict"], format: undefined, download: false });
  });
});
