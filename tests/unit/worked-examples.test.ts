import { describe, expect, it } from "vitest";
import { extractWorkedExamples } from "@/lib/verify/worked-examples";

describe("extractWorkedExamples", () => {
  it("reads lang, unescaped code and output", () => {
    const body = [
      '<WorkedExample id="we1" title="t" lang="c" subconcepts="x"',
      '  code={`#include <stdio.h>',
      'int main(void) { printf("%d\\n", 1); return 0; }`}',
      '  output="1"',
      "  steps={[]} />",
      '<WorkedExample id="we2" title="u" lang="python" code={`print(`+"`"+`a`+"`"+`)`} output="a" steps={[]} />',
    ].join("\n");
    const { examples, errors } = extractWorkedExamples(body);
    expect(errors).toEqual([]);
    expect(examples).toHaveLength(2);
    expect(examples[0]).toMatchObject({ id: "we1", lang: "c", output: "1" });
    expect(examples[0].code).toContain('printf("%d\\n", 1)');
  });

  it("reports examples without an output or with an unknown language", () => {
    const { examples, errors } = extractWorkedExamples('<WorkedExample id="a" lang="go" code={`x`} output="1" />\n<WorkedExample id="b" lang="c" code={`x`} />');
    expect(examples).toHaveLength(0);
    expect(errors).toEqual(["a: missing or unknown lang", "b: no output=\"…\" attribute"]);
  });

  it("skips prose examples (lang=\"text\", D-029) without errors", () => {
    const { examples, errors } = extractWorkedExamples('<WorkedExample id="p" title="t" lang="text" code={`He go home.`} output="He goes home." steps={[]} />');
    expect(examples).toHaveLength(0);
    expect(errors).toEqual([]);
  });
});
