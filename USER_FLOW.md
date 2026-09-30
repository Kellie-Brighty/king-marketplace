# Academic E-Commerce Platform: Comprehensive End-to-End User Flow (A - Z)

**Project Title:** Development of Web-Based Academic E-Commerce Model for University Students  
**Architecture:** React (SPA Frontend), Node.js / Express.js (REST Application Layer), Firebase Cloud Firestore & Auth (Database & Identity), Socket.io / Snapshot Listeners (Real-time Messaging).

---

## 1. System Personas & Roles

| Persona | Role Identifier | Primary Intent & Scope |
| :--- | :--- | :--- |
| **Student** | `student` | Discovery, purchasing, selling used academic materials, initiating textbook swaps/exchanges, sharing free notes/past questions, in-app messaging. |
| **External Store / Vendor** | `store` | Onboarding verified commercial bookshops, publishing new/commercial academic supplies, inventory management, campus pickup fulfillment. |
| **System Administrator** | `administrator` | Verification of vendor credentials, content moderation of listings, category taxonomy management, dispute resolution, platform governance. |

---

## 2. Interaction Topology Diagram

```mermaid
graph TD
    subgraph "Actors"
        S1["Student (Buyer / Seeker)"]
        S2["Student (Seller / Sharer)"]
        V["Verified Campus Store / Vendor"]
        A["System Administrator"]
    end

    subgraph "Core Platform Services"
        AUTH["Firebase Auth & Identity"]
        CATALOG["Academic Resource Catalog & Search"]
        CHAT["Real-Time Messaging (Socket.io/Firestore)"]
        TRANS["Transaction & Fulfillment Engine"]
        MOD["Admin Governance & Moderation"]
    end

    %% Student to Student
    S1 <-->|1. P2P Chat & Exchange Offer| CHAT
    S2 <-->|1. P2P Chat & Exchange Offer| CHAT
    S1 -->|2. Purchase / Swap Request| TRANS
    TRANS -->|3. Escrow / Handshake Notice| S2
    S2 -->|4. List Used Book / Note| CATALOG
    S1 -->|5. Search & Filter| CATALOG

    %% Student to Store
    V -->|6. List Commercial Stock & Inventory| CATALOG
    S1 -->|7. Place Store Order / Pickup Reservation| TRANS
    TRANS -->|8. Order Notification| V
    S1 <-->|9. Store Item Inquiries| CHAT
    V <-->|9. Customer Service| CHAT

    %% Vendor & Admin
    V -->|10. Submit Store Verification Request| MOD
    A -->|11. Approve / Reject Store Badge| MOD

    %% Moderation & Governance
    S1 -.->|12. Report Suspicious Listing/User| MOD
    S2 -.->|12. Report Suspicious Listing/User| MOD
    A -->|13. Approve / Reject Listings| CATALOG
    A -->|14. Manage Users & Categories| MOD
```

---

## 3. Detailed End-to-End User Flows (A to Z)

---

### Flow A: Student Onboarding, Discovery & Authentication
```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant UI as React Client
    participant Auth as Firebase Auth
    participant DB as Cloud Firestore

    S->>UI: Enters student email, department, matric number, password
    UI->>Auth: createUserWithEmailAndPassword()
    Auth-->>UI: Return UID
    UI->>DB: Write user profile (role: "student", status: "active")
    DB-->>UI: Profile confirmed
    UI-->>S: Redirect to Student Marketplace Dashboard
```
1. **Entry Point:** Student arrives at landing page and clicks **"Get Started / Register"**.
2. **Credential Submission:** Enters full name, university email/regular email, matric/department info, and password.
3. **Role Assignment:** System registers account under `role: "student"`.
4. **Dashboard View:** Student gains immediate access to the unified marketplace feed (search bar, category pills, filter by student listings or verified stores).

---

### Flow B: Store / Vendor Onboarding & Admin Verification
```mermaid
sequenceDiagram
    autonumber
    actor V as External Store
    participant UI as React Client
    participant DB as Cloud Firestore
    actor A as Administrator

    V->>UI: Registers as Vendor (Store Name, Campus Location, Business Docs)
    UI->>DB: Create store document (verificationStatus: "pending")
    DB-->>UI: Submission Received
    UI-->>V: Display "Pending Verification" Banner
    A->>UI: Opens Admin Dashboard > Store Verifications
    UI->>DB: Fetch pending stores & credentials
    A->>UI: Clicks "Approve & Grant Verified Badge"
    UI->>DB: Update store (verificationStatus: "verified")
    DB-->>UI: Real-time update emitted
    V->>UI: Receives "Verified Campus Store" Badge & Full Seller Access
```
1. **Vendor Application:** External store owner selects **"Register as Store"** (enters store legal name, physical campus kiosk/shop location, WhatsApp contact, trade permit or student union authorization).
2. **Restricted Mode:** Store profile is created with `verificationStatus: "pending"`. They cannot list commercial stock until verified.
3. **Admin Verification:** Administrator reviews store credentials in Admin Module and verifies the physical shop/credibility.
4. **Badge Activation:** Upon approval, store is issued a **Verified Campus Store** badge, enabling multi-quantity stock inventory listings and storefront URL.

---

### Flow C: Student $\leftrightarrow$ Student (C2C) P2P Commerce & Academic Resource Exchange

#### Sub-flow C.1: Peer-to-Peer Buying & Selling
```mermaid
sequenceDiagram
    autonumber
    actor Seller as Student Seller
    actor Buyer as Student Buyer
    participant Client as React Client
    participant DB as Cloud Firestore
    participant Chat as Real-time Chat Engine

    Seller->>Client: Uploads listing: "Engineering Maths - K.A. Stroud (Used)", price: ₦4,500
    Client->>DB: Create resource (resourceType: "sell", status: "approved")
    Buyer->>Client: Searches "Stroud", filters by [Peer Listings]
    Buyer->>Client: Clicks "Contact Seller" / "Initiate Purchase"
    Client->>Chat: Create or open conversation (buyerId, sellerId, resourceId)
    Buyer->>Chat: "Hi, can we meet at Hezekiah Oluwasanmi Library?"
    Seller->>Chat: "Yes, 2 PM today works!"
    Buyer->>Client: Confirms handshake & marks transaction complete
    Client->>DB: Update resource status to "sold", record transaction
```

#### Sub-flow C.2: Academic Resource Exchange (Book Swapping)
1. **Listing for Exchange:** Student lists a 200-level textbook (e.g., *CSC 201 Data Structures*) with `resourceType: "exchange"`, adding exchange note: *"Looking to swap for MTH 201 Real Analysis or PHY 201"*.
2. **Matching / Discovery:** Another student searching for *CSC 201* sees the **Swap Badge** instead of a price tag.
3. **Proposing Trade:** Clicking **"Propose Exchange"** prompts the seeker to choose one of their own active listings to offer as barter.
4. **Negotiation & Agreement:** Both students discuss book conditions inside in-app chat.
5. **Completion:** Both click **"Confirm Exchange Completed"**, archiving both listings from public search.

#### Sub-flow C.3: Free Academic Resource Sharing
1. **Upload:** Student uploads lecture summaries or solved past questions with `resourceType: "share"` (Price: ₦0 / Free Download).
2. **Direct Access:** Any authenticated student can instantly read/download without a payment gate.

---

### Flow D: Student $\leftrightarrow$ External Store (B2C) Commercial Fulfillment
```mermaid
sequenceDiagram
    autonumber
    actor S as Student Buyer
    actor V as External Store
    participant Client as React Client
    participant DB as Cloud Firestore

    V->>Client: Adds "Brand New Lab Coats (All Sizes)" - Stock: 50, Price: ₦6,500
    Client->>DB: Create resource (sellerType: "store", stockQuantity: 50)
    S->>Client: Finds item with [Verified Store] badge, selects Qty: 1
    S->>Client: Clicks "Reserve for Campus Pickup"
    Client->>DB: Create order (status: "pending_pickup"), decrement stockQuantity to 49
    DB-->>V: Instant Notification: "New order for 1x Lab Coat (Order #KNG-842)"
    V->>Client: Marks "Ready for Pickup at SUB Shop 14"
    S->>V: Student arrives at physical shop, presents Digital Order ID
    V->>Client: Confirms handoff -> Status: "completed"
    S->>Client: Leaves 5-star rating & review for the store
```

1. **Discovery:** Student searches for brand-new items (e.g., dissection kits, drawing boards, fresh syllabus textbooks) and filters by `Verified Stores`.
2. **Inventory Checking:** Real-time stock display shows remaining units (e.g., *"Only 3 left in stock"*).
3. **Order Placement:** Student reserves or orders the item for physical campus pickup or delivery.
4. **Store Notification:** Store dashboard alerts the vendor with buyer details and order number.
5. **Physical Handshake / Campus Pickup:** Buyer collects item at verified shop location, vendor verifies the order code, and status updates to `completed`.
6. **Review / Reputation:** Student rates the store, reinforcing vendor reliability metrics.

---

### Flow E: Store / Vendor $\leftrightarrow$ Administrator Governance Flow
```mermaid
sequenceDiagram
    autonumber
    actor V as Store / Vendor
    participant DB as Cloud Firestore
    actor A as Administrator

    V->>DB: Updates pricing or adds high-volume catalog items
    A->>DB: Audits active stores, reviews compliance & student feedback
    alt Policy Violation / Student Complaint
        A->>DB: Issues warning or temporarily suspends store listing
        DB-->>V: Vendor receives restriction alert with resolution steps
    else Good Standing
        A->>DB: Grants "Featured Campus Partner" spotlight
    end
```
1. **Listing Compliance:** External stores must adhere to academic material guidelines (no pirated copyrighted digital dumps, only genuine educational supplies).
2. **Quality Monitoring:** Admin monitors feedback and dispute rates associated with store accounts.
3. **Disciplinary Actions:** Admin can suspend store privileges, revoke verified badges, or ban recurring counterfeiters.

---

### Flow F: Administrator $\leftrightarrow$ Entire System Management
```mermaid
sequenceDiagram
    autonumber
    actor A as Administrator
    participant Client as Admin Panel
    participant DB as Cloud Firestore

    A->>Client: Navigates to "Category Management"
    Client->>DB: Add Category ("Faculty of Pharmacy Lab Manuals")
    A->>Client: Opens "Listing Moderation Queue"
    Client->>DB: Fetch pending / flagged resources
    A->>Client: Approves legitimate items, deletes spam / fraudulent posts
    A->>Client: Views System Analytics (Total Transactions, Active Users, P2P vs Store Volume)
```
1. **Taxonomy & Categorization:** Administrator adds or amends faculties, departments, and resource categories (*Textbooks, Past Questions, Software Tools, Lab Equipment*).
2. **Listing Moderation Queue:** Administrator inspects newly submitted materials or flagged posts.
3. **Platform Metrics:** Real-time metrics tracking:
   - Volume of P2P transactions vs. Store purchases.
   - Most in-demand courses/materials.
   - User growth and platform engagement.

---

## 4. Multi-Role Interaction Matrix

| Initiator | Target | Interaction Channel | Action & Outcome |
| :--- | :--- | :--- | :--- |
| **Student** | **Student** | Catalog & Real-time Chat | Inquires, negotiates price, arranges campus meeting, confirms P2P exchange or purchase. |
| **Student** | **Store** | Storefront & Order System | Places order for new books/lab tools, tracks campus pickup status, chats for stock inquiries. |
| **Student** | **Admin** | In-app Report Modal | Flags fraudulent posts, reports abusive users or counterfeit items. |
| **Store** | **Admin** | Store Onboarding Form | Submits business proof, requests verification badge, receives compliance decisions. |
| **Store** | **Student** | Order Fulfillment & Chat | Updates order statuses (*Ready for Pickup*), answers product questions, provides receipt/handover. |
| **Admin** | **Store** | Admin Management Panel | Approves/revokes store verification, audits inventory compliance, resolves vendor disputes. |
| **Admin** | **Student** | User Management Panel | Deactivates fraudulent accounts, resets credentials, manages user privileges. |
| **Admin** | **System** | Category & Config CRUD | Maintains course codes, departmental taxonomy, and monitors system health logs. |

---

## 5. Security, Trust & Campus Safety Measures

1. **Campus Safe Meetup Zones:** In-app messaging displays prompts encouraging students to complete P2P handshakes in public campus hubs (e.g., *Campus Library, Student Union Building (SUB), Faculty Cafeterias*).
2. **Two-Party Handshake Verification:** Both buyer and seller must confirm transaction completion on their interfaces before the listing is archived.
3. **Verified Badge Integrity:** Only physical campus vendors or authenticated campus bookshops with verifiable proof receive the green verification badge.
4. **Moderation & Automated Flagging:** Listings with suspicious keywords, non-academic items, or predatory prices are automatically routed to the Admin review queue.
