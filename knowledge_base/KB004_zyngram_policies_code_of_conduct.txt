# KB004: Zyngram Policies, Code of Conduct & Security Governance

- **Document ID**: KB004
- **Title**: Zyngram Code of Conduct, Promotional Guidelines, Partner Policies and Security Governance
- **Category**: Policies
- **Version**: Version 1.0
- **Status**: APPROVED
- **Source**: Zyngram Compliance, Legal & Technical Security Handbook 2026

---

## 1. Code of Conduct
All participants in the Zyngram ecosystem—including registered users, community moderators, franchise owners (Point, Center, Hub, Command), merchant partners, and delivery executives—must strictly adhere to the following principles:

1. **Integrity & Honesty**: Fair representation of services, accurate pricing without concealed fees, and zero misrepresentation of franchise affiliation.
2. **Respect & Community Safety**: Zero tolerance for harassment, hate speech, abusive language, discriminatory behavior, fraud, or spam within community groups and direct interactions.
3. **Data Confidentiality & Privacy**: Customer phone numbers, home addresses, geolocation traces, and transaction histories must never be extracted, shared, or exploited outside authorized platform operational flows.
4. **Anti-Collusion & Fair Play**: Prohibiting artificial inflation of transactions, circular recharge schemes, fake lead generation, or collusion to illegitimately claim commissions.

---

## 2. Promotional Guidelines for Franchise Partners
Franchise owners operate as ambassadors of the Zyngram brand. They must comply with strict promotional standards:

1. **Authorized Branding**: Only official, pre-approved logos, banners, marketing materials, and digital collateral provided by HQ may be used. Modifying Zyngram trademarks or creating unofficial marketing claims is strictly prohibited.
2. **Accurate Earnings Claims**: Franchise partners must never guarantee fixed income, misleading returns, or get-rich-quick opportunities. All earnings discussions must clearly reflect that commissions depend strictly on verified customer volume and active service utilization.
3. **Territorial Integrity**: Physical franchise marketing must stay focused within the designated geographic territory. Aggressive poaching across neighboring Point or Center boundaries is grounds for franchise review and suspension.
4. **Transparent Service Pricing**: Services (e.g., Mobile Recharge, utility bill pay) must be provided at the exact authorized platform prices. Surcharging customers beyond approved platform fees is strictly forbidden.

---

## 3. Data Protection, Role-Based Access Control (RBAC) & Scope Isolation
Zyngram enforces rigid security boundaries across data layers:

1. **Franchise Scope Isolation**:
   - A **Point Operator** can only access customer transactions and walk-in records originating within their assigned Point.
   - A **Center Operator** can access aggregated records within their Center and underlying Points, but cannot view data from other Centers.
   - A **Hub Operator** is restricted to their authorized Hub territory and subordinate Centers.
   - An **HQ Administrator** possesses global analytical visibility subject to audit logging.
2. **Separation of Customer and Franchise Domains**:
   - The Customer frontend never exposes franchise administrative logic, owner contact details, internal hierarchy nodes, or commission tables.
3. **Audit Logging Requirement**:
   - Every read, update, commission calculation, and admin status change must generate an immutable audit log entry recording: `timestamp`, `actor_id`, `actor_role`, `target_entity`, `action_type`, `ip_address`, and `result_status`.

---

## 4. Fraud Prevention & Anomaly Detection Policies
The system implements proactive monitoring rules:
1. **Velocity Checks**: Flag or temporarily suspend accounts with abnormal transaction spikes (e.g., more than 20 recharges in 5 minutes from a single device).
2. **Geolocation Inconsistency**: Flag transactions where device GPS coordinates contradict network IP geolocation beyond normal tolerance thresholds.
3. **Duplicate Prevention**: Enforce strict database uniqueness constraints on idempotency keys to eliminate duplicate transaction processing.
4. **Sanctions & Disciplinary Workflow**:
   - Level 1 Flag: Temporary commission freeze and automated audit alert.
   - Level 2 Flag: Manual review by Hub/Command compliance team.
   - Level 3 Infraction: Immediate franchise suspension, wallet freeze, and contract termination.
