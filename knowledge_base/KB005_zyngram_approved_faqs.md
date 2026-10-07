# KB005: Zyngram Approved FAQs & Comprehensive Operational Guidelines

- **Document ID**: KB005
- **Title**: Zyngram Approved Customer, Operator, and Franchise Comprehensive FAQs
- **Category**: FAQ
- **Version**: Version 2.0
- **Status**: APPROVED
- **Source**: Zyngram Customer Support, Technical Operations & Franchise Master Handbook 2026

---

## 1. General Platform & Ecosystem FAQs

### Q1: What is Zyngram?
**Answer**: Zyngram is a unified, multi-service digital ecosystem and social-commerce super-platform that seamlessly integrates social networking, essential digital utilities (mobile recharge, bill payments), e-commerce, hyperlocal delivery, and employment services into one single interconnected architecture.

### Q2: Who is Zynora?
**Answer**: Zynora is the official internal Zyngram Knowledge Intelligence System. Zynora operates on a strict, air-gapped, RAG-only (Retrieval-Augmented Generation) architecture, answering internal queries strictly from verified, approved Zyngram company, franchise, service, and policy documents without guessing or accessing external internet sources.

### Q3: What is the difference between B2B, B2C, and C2C on Zyngram?
**Answer**:
- **B2C (Business-to-Consumer)**: Direct service consumption where customers purchase utility recharges, order groceries, or book delivery services from verified platform merchants.
- **B2B (Business-to-Business)**: Commercial solutions enabling local stores, wholesalers, and enterprise suppliers to manage catalogs, bulk procurement, and merchant settlement.
- **C2C (Consumer-to-Consumer)**: Community-driven interactions where users share knowledge, refer friends, recommend trusted local services, and form localized interest circles (e.g., Young Professionals Circles).

---

## 2. Services & Mobile Recharge FAQs

### Q4: How does Mobile Recharge work on Zyngram?
**Answer**: Users navigate to the Services tab, select "Mobile Recharge", enter a valid 10-digit mobile number, select the telecom operator and geographic circle, choose an approved recharge plan or custom amount, and confirm payment. The system processes the transaction idempotently and issues an instant receipt.

### Q5: What telecom operators are supported for Mobile Recharge?
**Answer**: Zyngram supports all major licensed national and regional telecom operators: Airtel, Reliance Jio, Vodafone Idea (Vi), BSNL, and MTNL.

### Q6: What types of recharge packs are supported?
**Answer**: Supported recharge categories include Prepaid Talktime Top-ups, Unlimited Voice & Data Plans, High-Speed 4G/5G Data Add-ons, International/National Roaming Packs, SMS Bundles, and Postpaid Bill Settlements.

### Q7: What is the Mobile Recharge order lifecycle?
**Answer**: The transaction follows a strict five-stage lifecycle:
1. `INITIATED`: Order created with a unique UUID idempotency key.
2. `VALIDATED`: Mobile number, operator code, and amount verified.
3. `PROCESSING`: Transaction dispatched to payment gateway and telecom provider.
4. `CONFIRMED / SUCCESS`: Transaction completed, receipt generated, and franchise attribution triggered.
5. `FAILED / REFUNDED`: If provider fails, funds revert immediately to user's wallet.

### Q8: Why does Mobile Recharge require a UUID idempotency key?
**Answer**: The idempotency key ensures that network retries or accidental duplicate taps by a user cannot execute multiple deductions or generate duplicate franchise commissions for the same recharge request.

### Q9: What other utility services are available on Zyngram?
**Answer**: Zyngram provides bill payments for Electricity, Water, Piped Gas & LPG Cylinders, DTH Satellite TV subscriptions, Landline & Broadband internet, and FASTag toll recharges.

### Q10: How do hyperlocal logistics and courier services operate?
**Answer**: Zyngram connects local merchants and consumers through neighborhood Point and Center delivery executives, providing same-day intracity courier, grocery fulfillment, food delivery, and package pickup/drop.

### Q11: How does the Employment and Freelance Gig service work?
**Answer**: Zyngram provides a verified skill registry matching local job seekers and freelancers with verified B2B and consumer gigs, incorporating milestone tracking, work verification, and secure platform wallet disbursements.

---

## 3. Physical Franchise Hierarchy FAQs

### Q12: What is the physical franchise hierarchy in Zyngram?
**Answer**: The physical hierarchy governs physical infrastructure, customer walk-ins, and localized fulfillment in five ascending operational tiers:
1. **Point**: Neighborhood / village / ward retail touchpoint.
2. **Center**: Sub-division or municipal cluster hub overseeing multiple Points.
3. **Hub**: District or metropolitan aggregator managing multiple Centers.
4. **Command**: Regional or state-level administrative command.
5. **HQ (Headquarters)**: Central national leadership and financial governance.
**Sequence**: Point → Center → Hub → Command → HQ.

### Q13: What is the role of a Franchise Point?
**Answer**: A Point is the frontline retail presence. It provides localized assistance, handles customer walk-in queries, assists with manual utility bill payments or cash-in/cash-out, and coordinates last-mile delivery.

### Q14: What is the role of a Franchise Center?
**Answer**: A Center supervises 5 to 15 Points within a municipal ward or town cluster, managing partner onboarding, dispute resolution, localized stock distribution, and daily performance metrics.

### Q15: What is the role of a Franchise Hub?
**Answer**: A Hub manages regional operations across multiple municipal Centers within a district, overseeing logistics distribution, regional compliance, and franchise performance analytics.

### Q16: What is the role of Franchise Command?
**Answer**: Command directs strategic operational planning, regional marketing, partner dispute escalations, and revenue monitoring across an entire state or broad territory.

---

## 4. Digital Franchise Hierarchy FAQs

### Q17: What is the digital franchise hierarchy?
**Answer**: The digital franchise hierarchy governs virtual geographic traffic, online campaigns, and digital consumer acquisition in five ascending tiers:
1. **Digital Node**: Micro digital catchment unit corresponding to local IP and device clusters.
2. **Zone**: Postal code or sub-district digital cluster.
3. **Territory**: Aggregated geographic digital territory.
4. **Region**: State or multi-territory digital domain.
5. **Nation**: Nationwide digital domain managing nationwide campaigns and macro digital traffic.
**Sequence**: Digital Node → Zone → Territory → Region → Nation.

### Q18: What is the key difference between physical and digital franchises?
**Answer**: Physical franchises manage tangible real-world operations, storefronts, staff, and walk-in fulfillment. Digital franchises manage virtual geographic polygons, online acquisition campaigns, IP traffic routing, and cloud affiliate marketing.

---

## 5. Mapping, Attribution & Commission FAQs

### Q19: How are users and transactions mapped to franchises?
**Answer**: When a user registers or places an order, consented GPS coordinates are captured. The backend geospatial engine performs boundary matching to identify the covering Point, Center, Hub, and Command. This attribution snapshot is permanently saved with the transaction record.

### Q20: What happens if a user's location is reported as UNMAPPED?
**Answer**: If GPS coordinates fall outside known boundaries, the transaction proceeds under global platform governance, but the record is flagged as `UNMAPPED` and queued for manual administrative review. The system never guesses or assigns an arbitrary franchise.

### Q21: How are franchise commissions calculated and settled?
**Answer**: In the prototype configuration, approved transactions distribute 5% to Center, 5% to Hub, and 5% to Command. Commissions follow a five-stage lifecycle:
$$\text{CALCULATED} \longrightarrow \text{PENDING} \longrightarrow \text{ELIGIBLE} \longrightarrow \text{APPROVED / SETTLED} \longrightarrow \text{REVERSED (on cancellation)}$$

### Q22: Why are direct referral commissions stored separately from franchise commissions?
**Answer**: Referral commissions stem from interpersonal user invitations, while franchise commissions stem from geographic territory jurisdiction. Storing them in separate ledger entries with distinct `commission_type` identifiers guarantees auditability, prevents double counting, and ensures tax compliance.

### Q23: Can an operator view customer data or revenue from another Center or Hub?
**Answer**: No. Zyngram strictly enforces Role-Based Access Control (RBAC) and Scope Isolation. Operators can only query records within their assigned hierarchy; cross-franchise querying is blocked at the database query layer.

---

## 6. Policies, Code of Conduct & Fraud FAQs

### Q24: What are the core pillars of the Zyngram Code of Conduct?
**Answer**:
1. **Integrity & Honesty**: Transparent pricing, zero concealed charges, and accurate representation.
2. **Respect & Community Safety**: Zero tolerance for harassment, discrimination, or deceptive spam.
3. **Data Privacy**: Customer telephone numbers, coordinates, and purchase histories must never be leaked or exploited.
4. **Anti-Collusion**: Zero tolerance for artificial transaction inflation or circular recharge schemes.

### Q25: Can franchise owners guarantee fixed earnings in their marketing?
**Answer**: No. Promotional guidelines strictly prohibit promising guaranteed income, fixed monthly returns, or get-rich-quick claims. Earnings must always be accurately presented as performance-based commissions tied to verified customer transactions.

### Q26: What anomaly detection and fraud prevention mechanisms are active?
**Answer**: Zyngram monitors for:
- **Velocity Spikes**: More than 20 transactions in 5 minutes from one device/IP.
- **Geographic Mismatches**: GPS coordinates conflicting with network carrier IP data.
- **Duplicate Attempts**: Duplicate idempotency keys or repeated rapid transaction requests.
When anomalies occur, the system triggers a Level 1 flag, freezes pending commission disbursements, and alerts compliance teams.
