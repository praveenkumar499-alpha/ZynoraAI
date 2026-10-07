# KB002: Zyngram Franchise Structure & Hierarchies

- **Document ID**: KB002
- **Title**: Zyngram Franchise Structure (Physical & Digital) and Hierarchy Rules
- **Category**: Franchise
- **Version**: Version 1.0
- **Status**: APPROVED
- **Source**: Zyngram Operational Franchise Manual & Day 7-10 Architecture Specifications

---

## 1. Dual Franchise Hierarchy Architecture
Zyngram operates two complementary franchise architectures designed to balance physical operational presence with expansive digital-geographic reach:

### A. Physical Franchise Hierarchy
The Physical Franchise structure governs physical touchpoints, localized customer servicing, customer walk-ins, cash-in/cash-out, and localized operational fulfillment:
1. **Point**: The most localized operational unit (neighborhood/village/ward level). Directly handles customer walk-ins and local interactions.
2. **Center**: Oversees multiple local Points within an urban sub-division or municipal cluster.
3. **Hub**: Mid-level operational aggregation node managing multiple Centers across a district or urban zone.
4. **Command**: High-level regional leadership controlling and directing Hub operations across major state divisions.
5. **HQ (Headquarters)**: Central administrative body providing governance, financial clearing, and nationwide ecosystem oversight.

**Physical Hierarchy Sequence**:
$$\text{Point} \longrightarrow \text{Center} \longrightarrow \text{Hub} \longrightarrow \text{Command} \longrightarrow \text{HQ}$$

---

### B. Digital Franchise Hierarchy
The Digital Franchise structure governs digital traffic routing, cloud marketing attribution, online customer acquisition, and geographic virtual coverage:
1. **Digital Node**: Micro digital catchment unit matching localized IP/device clusters.
2. **Zone**: Aggregation of Digital Nodes across designated postal code or sub-district clusters.
3. **Territory**: Broader geographic operational zone spanning multiple zones.
4. **Region**: State or multi-territory digital management umbrella.
5. **Nation**: Top-level national digital domain controlling nationwide digital campaigns and macro-traffic.

**Digital Hierarchy Sequence**:
$$\text{Digital Node} \longrightarrow \text{Zone} \longrightarrow \text{Territory} \longrightarrow \text{Region} \longrightarrow \text{Nation}$$

---

## 2. Key Differences Between Physical and Digital Hierarchies
1. **Operational Focus**: Physical franchises focus on boots-on-the-ground support, local delivery hubs, inventory, and physical customer assistance. Digital franchises govern online service consumption, digital affiliate traffic, and cloud marketing attribution.
2. **Mapping Basis**: Physical units map to strict physical store locations, physical addresses, and walk-in facilities. Digital units map to geospatial polygons, pin code blocks, and digital user sessions.
3. **Scalability**: Digital franchises scale horizontally with minimal physical infrastructure, whereas physical franchises require commercial retail or operational setup.

---

## 3. Geographic Mapping & Customer Attribution Flow
When a customer registers or initiates an order (e.g., Mobile Recharge):
1. **Location Consent**: The customer grants device geolocation consent.
2. **Coordinate Capture**: The system captures precise GPS latitude and longitude coordinates.
3. **Boundary Matching**: The backend geospatial engine performs reverse-geocoding and spatial polygon intersection against pre-configured franchise boundaries.
4. **Attribution Snapshot**: The system identifies the matching `Point ID`, `Center ID`, `Hub ID`, and `Command ID`.
5. **Immutable Attribution**: This attribution is immutably snapshotted with the order. Historical orders strictly retain their original attribution snapshot even if franchise boundaries or ownership change later.
6. **Unmapped Handling**: If coordinates fall outside known boundaries, the system flags the transaction as `UNMAPPED` and routes it to manual administrative review. The system never guesses franchise attribution.

---

## 4. Multi-Level Commission Logic & Separation Rules
* **Commission Allocations (Development / Reference Prototype)**:
  - Center: 5%
  - Hub: 5%
  - Command: 5%
  *(Specific rates are configuration-driven in the database and never hard-coded).*
* **Strict Commission Separation**:
  - **Geographical Franchise Commission**: Tied directly to geographic territory and physical service enablement.
  - **Direct Referral Commission**: Tied strictly to user-to-user referral relationship.
  - *Rule*: Franchise commissions and referral commissions must be stored in distinct ledger entries with explicit `commission_type` codes to guarantee clean auditability and prevent double-dipping.
* **Commission Lifecycle**:
  $$\text{CALCULATED} \longrightarrow \text{PENDING} \longrightarrow \text{ELIGIBLE} \longrightarrow \text{APPROVED/SETTLED} \longrightarrow \text{REVERSED (if applicable)}$$
* **Security & Frontend Isolation Rule**:
  Customer frontend interfaces must **never** display or request Point, Center, Hub, Command IDs, commission rates, or backend attribution internals. Attribution happens strictly server-side.
