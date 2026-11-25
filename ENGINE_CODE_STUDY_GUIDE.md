# Prabhat Creations — Garment Manufacturing System (GMS)
## Four-Engine Code Study & Implementation Reference Guide

This document maps every **Engine**, **Technical Topic**, **File Path**, and **Code Implementation** in the project. Use this guide to study the codebase, understand how each functionality works, and prepare for your viva, evaluations, and project reviews.

---

## Architecture Overview: 4-Tier Layered Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                          CLIENT (BROWSER)                              │
│  React 19 SPA • Vite • Centralized API Service • AuthContext          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST (JSON + Bearer JWT)
┌───────────────────────────────────▼────────────────────────────────────┐
│ LAYER 1: PRESENTATION & API LAYER (Engine 1 - Web Technology)          │
│  Express 5 Routers • Controllers • authMiddleware • roleMiddleware     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Calls typed service methods
┌───────────────────────────────────▼────────────────────────────────────┐
│ LAYER 2: BUSINESS LOGIC / SERVICE LAYER (Engine 3 - DSA & Engine 4 - OS)│
│  Material Readiness Check • FIFO Stage Queues • FSM State Progression │
│  Stage Predecessor Mutex • Capacity Verification                       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Executes typed queries & transactions
┌───────────────────────────────────▼────────────────────────────────────┐
│ LAYER 3: DATA ACCESS LAYER (Engine 2 - DBMS)                           │
│  Prisma 7 Client Singleton • Atomic ACID Transactions (prisma.$trans) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ WebSocket Connection Pool
┌───────────────────────────────────▼────────────────────────────────────┐
│ LAYER 4: DATABASE LAYER (Engine 2 - DBMS)                              │
│  PostgreSQL on Neon • 12 Relational Tables • Foreign Keys • Indexes    │
└────────────────────────────────────────────────────────────────────────┘
```

---

# ENGINE 1: Web Technology (WT)
**Discipline Focus**: Client-Side SPA, Server-Side REST APIs, Security, Token Authentication & Role-Based Access Control (RBAC).

---

### Topic 1.1: JWT Authentication & Token Lifecycle
* **Functionality**: Secure stateless authentication using JSON Web Tokens. When a user signs in with valid credentials, the server signs a JWT containing user identity and role. Subsequent requests attach this token via the `Authorization: Bearer <token>` header.
* **Where It Is in the Code**:
  - **Token Generation**: [Backend/src/services/authService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/authService.ts#L38-L45)
    ```typescript
    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: "24h",
    });
    return { token, user: payload };
    ```
  - **Token Verification & Extraction Middleware**: [Backend/src/middleware/authMiddleware.ts](file:///d:/IMP_MINIPROJECT/Backend/src/middleware/authMiddleware.ts#L22-L65)
    ```typescript
    export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next(new AppError("Access denied. No authentication token provided.", 401));
      }
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, config.jwtSecret) as AuthenticatedUser;
      req.user = decoded; // Injects authenticated user into Express request
      next();
    }
    ```
  - **Client-Side Token Storage & Automatic Attachment**: [Frontend/src/services/api.js](file:///d:/IMP_MINIPROJECT/Frontend/src/services/api.js#L8-L19)
    ```javascript
    function getAuthHeader() {
      const token = localStorage.getItem('gms_token');
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
    ```

---

### Topic 1.2: Role-Based Access Control (RBAC Guards)
* **Functionality**: Enforces authorization boundaries between company roles (*Admin*, *General Manager*, *Production Supervisor*, etc.). If a user with an unauthorized role accesses an endpoint, the request is intercepted and returned as `403 Forbidden`.
* **Where It Is in the Code**:
  - **Role Middleware**: [Backend/src/middleware/roleMiddleware.ts](file:///d:/IMP_MINIPROJECT/Backend/src/middleware/roleMiddleware.ts#L5-L22)
    ```typescript
    export function requireRole(...allowedRoles: UserRole[]) {
      return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
          throw new AppError("Authentication required.", 401);
        }
        if (!allowedRoles.includes(req.user.role)) {
          throw new AppError(
            `Forbidden: Role '${req.user.role}' is not authorized. Required: [${allowedRoles.join(", ")}]`,
            403
          );
        }
        next();
      };
    }
    ```
  - **Route Protection Example**: [Backend/src/routes/authRoutes.ts](file:///d:/IMP_MINIPROJECT/Backend/src/routes/authRoutes.ts#L18-L21)
    ```typescript
    router.get("/users", authenticate, requireRole(ROLES.ADMIN), AuthController.listUsers);
    router.post("/users", authenticate, requireRole(ROLES.ADMIN), AuthController.createUser);
    ```

---

### Topic 1.3: Split-Screen Authentication UI
* **Functionality**: Responsive split-screen login page with brand showcase on the left and minimalist authentication form on the right. Allows instant role selection, credential auto-fill, and immediate role-based workspace routing.
* **Where It Is in the Code**:
  - **Component**: [Frontend/src/components/RoleSelect.jsx](file:///d:/IMP_MINIPROJECT/Frontend/src/components/RoleSelect.jsx#L150-L330)
  - **Styling**: [Frontend/src/index.css](file:///d:/IMP_MINIPROJECT/Frontend/src/index.css#L72-L245)
  - **Role Routing Logic**:
    ```javascript
    const res = await login(username.trim(), password.trim());
    const userRole = res?.user?.role || selectedRole?.name;
    let targetRoute = '/workspace'; // Default GM
    if (userRole === 'Admin') targetRoute = '/admin';
    else if (userRole === 'Production Supervisor') targetRoute = '/supervisor';
    navigate(targetRoute);
    ```

---

### Topic 1.4: Role-Specific Dashboards
* **Admin Portal**: [Frontend/src/components/Admin/AdminWorkspace.jsx](file:///d:/IMP_MINIPROJECT/Frontend/src/components/Admin/AdminWorkspace.jsx) — Workforce management, user registration, role creation, and supplier directory.
* **General Manager Workspace**: [Frontend/src/components/Phase1/Phase1Workspace.jsx](file:///d:/IMP_MINIPROJECT/Frontend/src/components/Phase1/Phase1Workspace.jsx) — Procurement orders, delivery receipts, stock verification, and master production plans.
* **Supervisor Floor Terminal**: [Frontend/src/components/Supervisor/SupervisorWorkspace.jsx](file:///d:/IMP_MINIPROJECT/Frontend/src/components/Supervisor/SupervisorWorkspace.jsx) — Batch generation, stage tracking (`Cutting`, `Stitching`, `Embroidery`, `Finishing`), daily progress output.

---

# ENGINE 2: Database Management System (DBMS)
**Discipline Focus**: Relational Modeling, 3NF Normalization, Composite Keys, Foreign Key Integrity & Multi-Table ACID Transactions.

---

### Topic 2.1: 12 Normalized Relational Tables & Integrity Constraints
* **Functionality**: Complete relational schema modeling factory entities with primary keys, composite keys, compound unique constraints, and foreign key relations.
* **Where It Is in the Code**: [Backend/prisma/schema.prisma](file:///d:/IMP_MINIPROJECT/Backend/prisma/schema.prisma)
  1. `USER`: Employee directory with unique usernames, encrypted passwords, and role designations.
  2. `SUPPLIER`: Raw fabric/trims vendor registry.
  3. `RAW_MATERIAL`: Master fabric/thread/trims catalog.
  4. `MATERIAL_ORDER`: Procurement order headers.
  5. `MATERIAL_ORDER_ITEM`: Multi-item procurement line items. Uses **Composite Primary Key**:
     ```prisma
     @@id([orderId, materialId])
     ```
     *Enforces that a specific material can only appear once per procurement order.*
  6. `PRODUCT`: Garment catalog (shirts, trousers, uniforms).
  7. `PRODUCTION_PLAN`: Factory production release plans.
  8. `BATCH`: Individual production lots. Uses **Compound Unique Constraint**:
     ```prisma
     @@unique([planId, batchNumber])
     ```
     *Guarantees batch numbers are strictly unique within each production plan.*
  9. `BATCH_STAGE`: 4 sequential stages (`Cutting`, `Stitching`, `Embroidery`, `Finishing`) per batch.
  10. `QC_INSPECTION`: Quality inspection pass/fail/rework records.
  11. `REWORK`: Defect reasons and rework tasks.
  12. `FINISHED_STOCK` & `DISPATCH`: Finished warehouse inventory and customer shipment tracking.

---

### Topic 2.2: Multi-Table Atomic ACID Transactions
* **Functionality**: Ensures complex business operations either complete 100% or roll back completely, preventing orphaned or corrupt database records.
* **Where It Is in the Code**:
  - **Atomic Multi-Item Procurement Order**: [Backend/src/services/materialOrderService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/materialOrderService.ts#L41-L95)
    ```typescript
    return prisma.$transaction(async (tx) => {
      // 1. Create order header
      const order = await tx.materialOrder.create({ ... });

      // 2. Insert all order items linked to orderId
      await tx.materialOrderItem.createMany({
        data: data.items.map((item) => ({
          orderId: order.orderId,
          materialId: item.materialId,
          quantity: item.quantity,
        })),
      });

      return tx.materialOrder.findUnique({ where: { orderId: order.orderId }, include: { items: true } });
    });
    ```
    *If any line-item fails (e.g. invalid `materialId`), the order header is rolled back.*

  - **Atomic Batch Creation & 4-Stage Instantiation**: [Backend/src/services/batchService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/batchService.ts#L53-L125)
    ```typescript
    return prisma.$transaction(async (tx) => {
      // 1. Create batch
      const batch = await tx.batch.create({ ... });

      // 2. Automatically instantiate the 4 standard production stages
      const stagesData = PRODUCTION_STAGES.map((stageName) => ({
        batchId: batch.batchId,
        stageName,
        status: STAGE_STATUS.PENDING,
      }));
      await tx.batchStage.createMany({ data: stagesData });

      return tx.batch.findUnique({ where: { batchId: batch.batchId }, include: { stages: true } });
    });
    ```

---

### Topic 2.3: Neon Serverless WebSocket Database Connection
* **Functionality**: Connects Express backend to PostgreSQL on Neon using high-performance WebSocket connection pooling without holding permanent TCP sockets.
* **Where It Is in the Code**: [Backend/src/lib/prisma.ts](file:///d:/IMP_MINIPROJECT/Backend/src/lib/prisma.ts#L1-L26)
  ```typescript
  import { neonConfig } from "@neondatabase/serverless";
  import ws from "ws";
  import { PrismaNeon } from "@prisma/adapter-neon";
  import { PrismaClient } from "../../generated/prisma/client.js";

  neonConfig.webSocketConstructor = ws;
  const adapter = new PrismaNeon({ connectionString });
  export const prisma = new PrismaClient({ adapter });
  ```

---

# ENGINE 3: Data Structures & Algorithms + OOP (DSA + OOP)
**Discipline Focus**: Object-Oriented Domain Encapsulation, Mathematical Stock Aggregations, FIFO Workstation Queues & Boundary Validations.

---

### Topic 3.1: Material Readiness Check Algorithm
* **Functionality**: $O(N)$ computational algorithm evaluating whether factory stock satisfies manufacturing demand before releasing a production plan to the shop floor.
* **Algorithm Steps**:
  1. Retrieve total verified delivered stock for the required fabric from `MATERIAL_ORDER_ITEM` where `status = "Verified"`.
  2. Compute total fabric already committed to ongoing active production plans (`status = "Planned"` or `"In Production"`).
  3. Calculate net available stock: $\text{AvailableStock} = \text{VerifiedStock} - \text{AllocatedStock}$.
  4. Compare with plan requirement: if $\text{AvailableStock} < \text{TargetQuantity}$, throw domain error and block plan creation.
* **Where It Is in the Code**: [Backend/src/services/productionPlanService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/productionPlanService.ts#L16-L75)
  ```typescript
  // 1. Aggregate verified received stock
  const verifiedOrders = await prisma.materialOrderItem.findMany({
    where: { materialOrder: { status: ORDER_STATUS.VERIFIED } }
  });
  const totalVerifiedStock = verifiedOrders.reduce((sum, item) => sum + Number(item.quantity), 0);

  // 2. Aggregate stock already allocated to active plans
  const activePlans = await prisma.productionPlan.findMany({
    where: { status: { in: ["Planned", "In Production"] } }
  });
  const totalAllocatedStock = activePlans.reduce((sum, p) => sum + p.targetQuantity, 0);

  // 3. Compute net available stock
  const availableStock = totalVerifiedStock - totalAllocatedStock;

  // 4. Decision Gate
  if (availableStock < data.targetQuantity) {
    throw new AppError(
      `Material readiness check failed: Total verified available stock (${availableStock}) is insufficient for requested target quantity (${data.targetQuantity}).`,
      400
    );
  }
  ```

---

### Topic 3.2: FIFO Workstation Queue (Queue ADT)
* **Functionality**: Models physical waiting lines in front of each manufacturing cell (`Cutting`, `Stitching`, `Embroidery`, `Finishing`). Batches that finish their predecessor stage enter the queue in First-In, First-Out order.
* **Where It Is in the Code**: [Backend/src/services/batchService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/batchService.ts#L441-L535)
  - **Queue Inspection (`getStageQueue`)**:
    ```typescript
    static async getStageQueue(stageName: string) {
      return prisma.batchStage.findMany({
        where: {
          stageName,
          status: STAGE_STATUS.PENDING,
          batch: { status: BATCH_STATUS.IN_PRODUCTION },
        },
        orderBy: { batchId: "asc" }, // Enforces FIFO arrival order
        include: { batch: { include: { productionPlan: { include: { product: true } } } } },
      });
    }
    ```
  - **Atomic Queue Dequeue & Workstation Allocation (`offerNextBatch`)**:
    ```typescript
    static async offerNextBatch(stageName: string) {
      const queue = await this.getStageQueue(stageName);
      if (queue.length === 0) {
        throw new AppError(`No waiting batches found in queue for stage '${stageName}'.`, 404);
      }
      const nextStage = queue[0]; // Head of the FIFO queue
      return this.updateStageStatus(nextStage.batchId, nextStage.stageId, STAGE_STATUS.IN_PROGRESS);
    }
    ```

---

### Topic 3.3: Plan Capacity Boundary Validation
* **Functionality**: Ensures that the sum of batch quantities generated by the supervisor does not exceed the parent production plan's maximum capacity.
* **Where It Is in the Code**: [Backend/src/services/batchService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/batchService.ts#L65-L85)
  ```typescript
  const existingBatches = await prisma.batch.findMany({ where: { planId: data.planId } });
  const currentTotalQuantity = existingBatches.reduce((sum, b) => sum + b.quantity, 0);
  const remainingCapacity = plan.targetQuantity - currentTotalQuantity;

  if (data.quantity > remainingCapacity) {
    throw new AppError(
      `Batch quantity (${data.quantity}) exceeds remaining plan capacity (${remainingCapacity}).`,
      400
    );
  }
  ```

---

# ENGINE 4: OS & Domain Mutex Synchronization (OS + DMS)
**Discipline Focus**: Process Synchronization, Finite State Machine (FSM) Lifecycle, Mutual Exclusion & Concurrency Protection.

---

### Topic 4.1: Finite State Machine (FSM) Lifecycle Governance
* **Functionality**: Enforces a formal state-transition graph on procurement orders. States may only advance forward along permissible paths.
* **State Transition Graph**:
  $$\text{Pending} \xrightarrow{\text{Mark Ordered}} \text{Ordered} \xrightarrow{\text{Record Delivery}} \text{Received} \xrightarrow{\text{GM Verify}} \text{Verified}$$
* **Where It Is in the Code**:
  - **Transition Table Definition**: [Backend/src/config/index.ts](file:///d:/IMP_MINIPROJECT/Backend/src/config/index.ts#L23-L37)
    ```typescript
    export const ORDER_STATUS = {
      PENDING: "Pending",
      ORDERED: "Ordered",
      RECEIVED: "Received",
      VERIFIED: "Verified",
    } as const;

    export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
      Pending: ["Ordered"],
      Ordered: ["Received"],
      Received: ["Verified"],
      Verified: [], // Final terminal state
    };
    ```
  - **FSM Transition Interceptor**: [Backend/src/services/materialOrderService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/materialOrderService.ts#L100-L125)
    ```typescript
    const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus];
    if (!allowedNext.includes(targetStatus)) {
      throw new AppError(
        `Invalid status transition from '${currentStatus}' to '${targetStatus}'. Allowed: [${allowedNext.join(", ")}]`,
        400
      );
    }
    ```

---

### Topic 4.2: Sequential Stage Predecessor Mutex (DAG Synchronization)
* **Functionality**: Simulates mutual exclusion and stage prerequisite synchronization on the factory floor. A stage cannot enter `In Progress` until the preceding stage in the pipeline is `Completed`.
* **Stage Order**:
  $$\text{Cutting (Stage 0)} \longrightarrow \text{Stitching (Stage 1)} \longrightarrow \text{Embroidery (Stage 2)} \longrightarrow \text{Finishing (Stage 3)}$$
* **Where It Is in the Code**: [Backend/src/services/batchService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/batchService.ts#L247-L325)
  ```typescript
  // Find index of current stage in the directed pipeline
  const currentIndex = PRODUCTION_STAGES.indexOf(currentStage.stageName as ProductionStageName);

  if (targetStatus === STAGE_STATUS.IN_PROGRESS && currentIndex > 0) {
    const predecessorStageName = PRODUCTION_STAGES[currentIndex - 1];
    const predecessorStage = batch.stages.find((s) => s.stageName === predecessorStageName);

    // MUTEX CHECK: Predecessor must be Completed
    if (!predecessorStage || predecessorStage.status !== STAGE_STATUS.COMPLETED) {
      throw new AppError(
        `Predecessor stage '${predecessorStageName}' must be completed before starting '${currentStage.stageName}'. Current predecessor status: '${predecessorStage?.status || "Unknown"}'.`,
        400
      );
    }
  }
  ```

---

### Topic 4.3: Delivery Receipt Quality Gate
* **Functionality**: Ensures physical delivered materials pass initial condition verification before the General Manager can commit them into inventory.
* **Where It Is in the Code**: [Backend/src/services/materialOrderService.ts](file:///d:/IMP_MINIPROJECT/Backend/src/services/materialOrderService.ts#L301-L340)
  ```typescript
  // Condition check: reject damaged deliveries from entering active stock
  if (order.receiptCondition === "Damaged") {
    throw new AppError(
      "Cannot verify order: Delivery receipt condition is flagged as 'Damaged'. Return to supplier.",
      400
    );
  }
  ```

---

## Quick Reference Summary Table

| Engine | Topic | File Path | Line Range | Key Concept |
| :---: | :--- | :--- | :---: | :--- |
| **E1** | JWT Authentication | `Backend/src/middleware/authMiddleware.ts` | Lines 22–65 | Token verification & `req.user` injection |
| **E1** | Role-Based Access Control | `Backend/src/middleware/roleMiddleware.ts` | Lines 5–22 | `requireRole(...)` authorization guards |
| **E1** | Split-Screen Auth UI | `Frontend/src/components/RoleSelect.jsx` | Full File | Responsive dual-column login |
| **E2** | Relational Models & Keys | `Backend/prisma/schema.prisma` | Lines 16–238 | 12 tables, composite & unique keys |
| **E2** | Atomic ACID Transactions | `Backend/src/services/materialOrderService.ts` | Lines 41–95 | `prisma.$transaction` order persistence |
| **E2** | Atomic Batch & 4 Stages | `Backend/src/services/batchService.ts` | Lines 53–125 | Batch + 4 stage creation in 1 commit |
| **E3** | Material Readiness Check | `Backend/src/services/productionPlanService.ts` | Lines 16–75 | $O(N)$ stock aggregation vs demand |
| **E3** | FIFO Workstation Queue | `Backend/src/services/batchService.ts` | Lines 441–535 | Queue ADT and `offerNextBatch` dequeue |
| **E3** | Plan Capacity Check | `Backend/src/services/batchService.ts` | Lines 65–85 | $\sum \text{Batches} \le \text{Plan Capacity}$ |
| **E4** | FSM Order Lifecycle | `Backend/src/config/index.ts` | Lines 23–37 | One-way state progression table |
| **E4** | Stage Predecessor Mutex | `Backend/src/services/batchService.ts` | Lines 247–325 | Stage $S_{i-1}$ must be `Completed` |
| **E4** | Quality Condition Gate | `Backend/src/services/materialOrderService.ts` | Lines 301–340 | Blocks `Damaged` delivery verification |

---

*Document compiled and verified for Prabhat Creations GMS (Branch: `vaibhav`).*
