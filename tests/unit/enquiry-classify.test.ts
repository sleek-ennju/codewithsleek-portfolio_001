import { describe, expect, it } from "vitest";

import { classifyEnquiry } from "../../src/features/enquiries/classify";

describe("classifyEnquiry", () => {
  it("files the SEO pitch that reached the inbox on 27 Nov 2026 as a pitch", () => {
    const message = `Hi https://www.codewithsleek.com/,

Do you want rank your website on the 1st page of Google?

We can help you in putting your website on Google top page and getting more customers.Would you like to optimize your site?

I will be happy to share with you our pricing and proposals.

May I send you SEO Packages/Cost?`;
    expect(classifyEnquiry({ message }).pitch).toBe(true);
  });

  it("keeps a genuine project enquiry as a lead, even when it mentions SEO", () => {
    const message =
      "We run a bakery in Lagos and need a new website with online ordering. Our current site is slow and has poor SEO. Could you help?";
    expect(classifyEnquiry({ message, needs: ["A new website", "An online store or payments"] }).pitch).toBe(false);
  });

  it("files an outsourcing offer as a pitch", () => {
    const message =
      "Our team can help with offshore development. Would you like to outsource your projects to our white label developers?";
    expect(classifyEnquiry({ message }).pitch).toBe(true);
  });

  it("needs more signals before filing someone who described their own needs", () => {
    const message = "Would you like to quote for our website? We want to rank higher on Google for 'Lagos bakery'.";
    expect(classifyEnquiry({ message, needs: ["A new website"] }).pitch).toBe(false);
  });
});
