# Business Decisions

All five owner questions are resolved:

1. **Dispatch origin:** Boya Bazar, `17.0956, 80.6089`.
2. **Serviceability:** maximum **200 km Google road distance**.
3. **Provider outage:** reject the quote; no Haversine pricing/eligibility fallback.
4. **Free delivery:** qualifying product subtotal after discount and tax, excluding delivery, must be at least **₹2,000**.
5. **Fee formula:** keep the existing server schedule and align clients/active endpoints to it, including its 2 km discontinuity and ₹150 cap.

Account deletion follows the requested e-commerce pattern: deactivate the account and revoke sessions, clear transient data, minimize/redact personal fields where supported, and preserve order/payment/financial records for legitimate operational, claim, fraud, and accounting needs. This does not claim to reproduce Amazon or Flipkart's internal systems or retention durations. Their published privacy notices describe retention tied to purpose, applicable law, fraud prevention, and legal claims: [Amazon India privacy notice](https://blueprints.amazon.in/help/terms?page=privacy-notice) and [Flipkart privacy policy](https://firedrops.flipkart.com/Privacy_policy.html).
