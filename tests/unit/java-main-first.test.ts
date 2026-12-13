import { describe, expect, it } from "vitest";
import { mainFirstJava } from "@/lib/runner/piston";

describe("mainFirstJava", () => {
  it("moves helper classes after Main and keeps imports on top", () => {
    const src = ["import java.util.*;", "class A { }", "class B extends A { }", "public class Main {", "    public static void main(String[] a) { }", "}"].join("\n");
    expect(mainFirstJava(src).split("\n")).toEqual(["import java.util.*;", "public class Main {", "    public static void main(String[] a) { }", "}", "class A { }", "class B extends A { }"]);
  });
  it("leaves code alone when Main is already first", () => {
    const src = "public class Main {\n}\nclass A { }";
    expect(mainFirstJava(src)).toBe(src);
  });
});
