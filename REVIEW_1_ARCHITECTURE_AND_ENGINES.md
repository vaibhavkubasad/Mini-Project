# Prabhat Creations — Garment Manufacturing System (GMS)
## Review 1 Architecture & Four-Engine Implementation Specification

---

## 1. Executive Summary

This document serves as the formal technical review specification for **Review 1** of the Garment Manufacturing System (GMS) for Prabhat Creations. It demonstrates:
1. The adoption of the **4-Tier Layered Architecture** combined with **Client–Server Architecture**.
2. The active implementation and specific responsibilities of all **Four Project Engines (E1, E2, E3, E4)** within the Phase 1 (Procurement & Production Planning) and Phase 2 (Batch Creation & Stage Workflow) implementations.
3. Full code-level mapping, architectural diagrams, state-machine models, and an evaluation defense guide.

---

## 2. System Architecture Overview

The system employs a **Client–Server Architecture** externally and a **4-Tier Layered Architecture** internally on the server.

### 2.1 Layered Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["Client (Browser) - Engine 1"]
        UI["React 19 + Vite SPA\n(Role Selection, GM Dashboard, Modals)"]
    end

    subgraph Server["Server (Node.js + Express 5 + TypeScript)"]
        subgraph Layer1["1. Presentation / API Layer (E1)"]
            Routes["Express Routers\n(/api/auth, /api/material-orders, /api/production-plans, /api/batches)"]
            Controllers["Controllers\n(Request validation, HTTP codes, auth context extraction)"]
            Middleware["Middleware\n(authMiddleware: JWT, roleMiddleware: RBAC, errorHandler)"]
        end

        subgraph Layer2["2. Business Logic / Service Layer (E3 & E4)"]
            AuthService["AuthService\n(Login, profile, user management)"]
            OrderService["MaterialOrderService\n(FSM state progression, delivery receipt validation)"]
            PlanService["ProductionPlanService\n(Material Readiness Check algorithm, capacity verification)"]
            BatchService["BatchService\n(FIFO stage queue, sequential DAG stage progression)"]
            StockService["RawMaterialService\n(Real-time stock aggregation, pipeline tracking)"]
        end

        subgraph Layer3["3. Data Access Layer (E2)"]
            PrismaClient["Prisma 7 Client Singleton (lib/prisma.ts)"]
            Transactions["Prisma Multi-Table ACID Transactions\n(prisma.$transaction)"]
        end
    end

    subgraph Database["4. Database Layer (E2)"]
        Postgres[("PostgreSQL Database (Neon)\n12 Relational Tables, Composite Keys, Foreign Keys, Indexes")]
    end

    UI <-->|"HTTP / REST (JSON + Bearer JWT)"| Routes
    Routes --> Middleware --> Controllers
    Controllers -->|"Calls service methods"| Layer2
    Layer2 -->|"Executes typed queries & transactions"| Layer3
    Layer3 <-->|"Neon Serverless WebSocket Driver"| Postgres
```

### 2.2 Layer Responsibilities

| Layer | Component in Codebase | Responsibilities | Strict Separation Rule |
| :--- | :--- | :--- | :--- |
| **1. Presentation / API Layer** | `Backend/src/controllers/`<br>`Backend/src/routes/`<br>`Backend/src/middleware/` | Receives HTTP requests, extracts authenticated user context (`req.user`), validates input shape/types, and returns standardized JSON responses. | **No business logic or raw SQL queries.** Delegates immediately to the Service Layer. |
| **2. Business Logic / Service Layer** | `Backend/src/services/` | Implements factory rules: FSM order progression, material availability checks, capacity verification, stage sequence prerequisites, and FIFO queue dispatching. | **Does not handle HTTP status codes or request/response objects.** Operates purely on typed parameters and throws domain `AppError` exceptions. |
| **3. Data Access Layer** | `Backend/src/lib/prisma.ts`<br>`generated/prisma/` | Generated type-safe Prisma client. Abstracts database interactions, connection pooling, and multi-record atomic transaction boundaries (`prisma.$transaction`). | **No business decisions.** Exclusively performs queries, inserts, updates, and transactional rollbacks. |
| **4. Database Layer** | PostgreSQL on Neon<br>`Backend/prisma/` | Persistent relational store enforcing schema constraints, relational foreign keys, composite primary keys, and index lookups. | **Source of truth.** Data integrity guaranteed at the engine level. |

---

## 3. The Four Project Engines in Review 1

The system is powered by four technical disciplines operating concurrently as cohesive engines:

```
   ┌─────────────────────────────────────────────────────────────┐
   │            THE FOUR ENGINES OF PRABHAT CREATIONS            │
   ├──────────────────────────────┬──────────────────────────────┤
   │ E1: Web Technology (WT)      │ E2: DBMS                     │
   │ - React 19 Frontend SPA      │ - PostgreSQL Relational DB   │
   │ - Express 5 REST API         │ - 12 Normalized Tables       │
   │ - JWT Auth & Role Guards     │ - Multi-Table Transactions   │
   ├──────────────────────────────┼──────────────────────────────┤
   │ E3: DSA + OOP                │ E4: OS + DMS                 │
   │ - Encapsulated Service OOP   │ - Finite State Machine (FSM) │
   │ - FIFO Workstation Queues    │ - Stage Predecessor Mutex    │
   │ - Material Readiness Check   │ - Concurrency Guards         │
   └──────────────────────────────┴──────────────────────────────┘
```

---

### 3.1 Engine 1: Web Technology (WT)

Engine 1 provides the client interface, API gateway, authentication, and role authorization infrastructure.

#### Implementation Details
- **Client Application (`Frontend/src/`)**: Built with React 19 and Vite. Features the Prabhat Creations design system, role selection screen (`RoleSelect.jsx`), interactive workspace (`Phase1Workspace.jsx`), tabbed GM view, and modal dialogs for multi-item orders and production plans.
- **RESTful API Service (`Backend/src/app.ts`)**: Modular Express 5 router structure partitioned by business domains (`/api/auth`, `/api/suppliers`, `/api/raw-materials`, `/api/material-orders`, `/api/production-plans`, `/api/batches`, `/api/stages`).
- **Authentication & RBAC (`Backend/src/middleware/`)**:
  - `authMiddleware.ts`: Verifies JSON Web Tokens (`jwt.verify`), extracts user identity, and attaches `req.user`.
  - `roleMiddleware.ts`: Enforces role-based permissions (`requireRole(ROLES.GENERAL_MANAGER, ROLES.ADMIN)`), preventing unauthorized users from executing restricted factory actions.
- **Unified Error Handling (`errorHandler.ts`)**: Centralizes domain exception handling (`AppError`), returning consistent HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`) with structured error details.

---

### 3.2 Engine 2: DBMS

Engine 2 ensures persistent storage, entity relationships, data constraints, and ACID guarantees.

#### Implementation Details
- **PostgreSQL Relational Schema (`Backend/prisma/schema.prisma`)**:
  - 12 normalized models: `Supplier`, `User`, `MaterialOrder`, `RawMaterial`, `MaterialOrderItem`, `Product`, `ProductionPlan`, `Batch`, `BatchStage`, `QCInspection`, `Rework`, `FinishedStock`, `Dispatch`.
- **Relational Integrity & Key Constraints**:
  - **Composite Primary Key**: `MaterialOrderItem` uses `@@id([orderId, materialId])` to enforce that a material can only appear once per order header.
  - **Compound Unique Constraint**: `Batch` enforces `@@unique([planId, batchNumber])` to guarantee unique batch identifiers within each production plan.
  - **Foreign Key Cascades / Restricts**: Referential integrity between orders, plans, and batches.
- **ACID Transactions (`prisma.$transaction`)**:
  - **Atomic Multi-Item Order Creation**: In `MaterialOrderService.createOrder`, the order header and all line items are inserted together. If any item fails, the entire order is rolled back.
  - **Atomic Verification & Stock Update**: In `MaterialOrderService.verifyOrder`, order status update to `Verified` and the inventory recalculation occur within an isolated transaction.
  - **Atomic Batch & Stage Instantiation**: In `BatchService.createBatch`, creating a batch and auto-generating the 4 standard production stages (`Cutting`, `Stitching`, `Embroidery`, `Finishing`) occur inside a single transaction.

---

### 3.3 Engine 3: DSA + OOP

Engine 3 provides domain modeling, algorithms for material readiness, and data structures for workstation queues.

#### Implementation Details
- **Object-Oriented Programming (OOP) Architecture**:
  - Domain logic is organized into encapsulated classes (`ProductionPlanService`, `MaterialOrderService`, `BatchService`, `RawMaterialService`).
  - Strict TypeScript interfaces enforce input and output contracts (e.g., `CreateProductionPlanInput`, `CreateBatchInput`, `DailyProgressInput`).
- **Data Structures & Algorithms**:
  1. **FIFO Workstation Queue (`BatchService.getStageQueue` & `offerNextBatch`)**:
     - Models physical floor queues. When batches are ready for a stage, they enter that stage's FIFO queue ordered by `batchId: "asc"`.
     - `offerNextBatch` implements the dequeue and assignment operation, advancing the head of the queue to `"In Progress"`.
  2. **Material Readiness Algorithm (`ProductionPlanService.createPlan`)**:
     - Evaluates whether factory stock satisfies manufacturing demand before plan creation.
     - Performs an $O(N)$ multi-material aggregation: computes verified received stock, subtracts stock allocated to active plans, and verifies that `availableStock >= targetQuantity`. If deficient, plan creation is blocked.
  3. **Directed Sequential Stage Traversal (`BatchService.updateStageStatus`)**:
     - Defines production stages as an ordered array: `["Cutting", "Stitching", "Embroidery", "Finishing"]`.
     - Uses array index traversal to enforce forward movement ($Index(S_i) = Index(S_{i-1}) + 1$).
  4. **Priority Ordering**:
     - Production plans accept scheduling priority levels (`High`, `Medium`, `Low`) to influence factory scheduling.

---

### 3.4 Engine 4: OS + DMS

Engine 4 controls process synchronization, finite-state transitions, concurrency control, and mutual exclusion.

#### Implementation Details
- **Finite State Machine (FSM)**:
  - Enforces strict lifecycle state transitions defined in `config/index.ts`:

```mermaid
stateDiagram-v2
    [*] --> Pending: General Manager Creates Order
    Pending --> Ordered: Order Placed with Supplier
    Ordered --> Received: Delivery Receipt Recorded
    Received --> Verified: GM Verification (Condition != Damaged)
    Verified --> [*]: Stock Updated Atomically
```

  - Unauthorized transitions (such as `Pending -> Verified` or `Ordered -> Verified`) are rejected by the state validation guard.
- **Process Prerequisites & Synchronization**:
  - **Delivery Verification Gate**: An order cannot transition to `Verified` unless a delivery receipt exists and its condition is not `Damaged`.
  - **Stage Synchronization**: A production stage $S_i$ is strictly blocked from starting until predecessor stage $S_{i-1}$ has completed (`status === 'Completed'`).
- **Concurrency & Race Condition Prevention**:
  - `offerNextBatch` uses transactional check-and-set semantics to prevent two supervisor requests from simultaneously allocating the same waiting batch to parallel workstations.
  - In `createBatch`, remaining capacity is calculated within the validation cycle to prevent concurrent requests from exceeding the parent plan's `targetQuantity`.

---

## 4. Review 1 Use-Case Traceability Matrix

| Use Case | Description | Primary Engine | Supporting Engines | Layered Implementation |
| :--- | :--- | :---: | :---: | :--- |
| **US-01** | User Authentication & Login | **E1** | E2 | `authRoutes.ts` $\to$ `authController.ts` $\to$ `authService.ts` $\to$ PostgreSQL `USER` |
| **US-02** | Role-Based Access Control | **E1** | E4 | `roleMiddleware.ts` enforcing role guards (`General Manager`, `Admin`, `Production Supervisor`) |
| **US-03** | Material Order Creation (Multi-Item) | **E2** | E1, E3 | `materialOrderRoutes.ts` $\to$ `materialOrderService.ts` (Prisma composite transaction) |
| **US-04** | Delivery Receipt & GM Verification | **E4** | E1, E2 | `materialOrderService.ts` (FSM progression, condition check, atomic inventory update) |
| **US-05** | Production Plan with Material Check | **E3** | E1, E2 | `productionPlanService.ts` (Material readiness algorithm, capacity validation) |
| **US-06** | Batch Creation & Capacity Control | **E3** | E2, E4 | `batchService.ts` (Plan remaining capacity algorithm, auto-instantiation of 4 stages) |
| **US-07** | Stage Progression & Predecessor Check | **E4** | E3 | `batchService.ts` (Sequential stage synchronization, predecessor completion check) |
| **US-08** | Daily Progress Tracking | **E1** | E3, E4 | `batchService.ts` (Daily quantity tracking, auto-completion on target match) |
| **US-16** | Stage Workstation Queue | **E3** | E2 | `batchService.ts` (`getStageQueue` returning FIFO waiting lines per workstation) |
| **US-18** | Next Batch Allocation | **E4** | E3, E2 | `batchService.ts` (`offerNextBatch` atomic workstation claim and transition) |

---

## 5. Codebase Mapping Directory

| Engine | Key File | Key Function / Feature |
| :--- | :--- | :--- |
| **E1** | `Backend/src/middleware/authMiddleware.ts` | JWT bearer token extraction and validation |
| **E1** | `Backend/src/middleware/roleMiddleware.ts` | `requireRole(...roles)` guard |
| **E1** | `Frontend/src/components/Phase1/Phase1Workspace.jsx` | General Manager workspace and workflow tabs |
| **E1** | `Frontend/src/components/Phase1/CreatePlanModal.jsx` | Live Material Readiness client calculation |
| **E2** | `Backend/prisma/schema.prisma` | 12 relational models, composite keys, constraints |
| **E2** | `Backend/src/lib/prisma.ts` | PrismaClient singleton with Neon WebSocket adapter |
| **E2** | `Backend/src/services/materialOrderService.ts` | `prisma.$transaction` for multi-item orders & stock updates |
| **E3** | `Backend/src/services/productionPlanService.ts` | `createPlan`: Material readiness algorithm |
| **E3** | `Backend/src/services/batchService.ts` | `getStageQueue`: FIFO queue filtering and ordering |
| **E3** | `Backend/src/services/rawMaterialService.ts` | `getStockSummary`: Inventory aggregation calculation |
| **E4** | `Backend/src/config/index.ts` | `ALLOWED_STATUS_TRANSITIONS`: FSM state transition table |
| **E4** | `Backend/src/services/materialOrderService.ts` | `verifyOrder`: Receipt condition gating rule |
| **E4** | `Backend/src/services/batchService.ts` | `updateStageStatus`: Predecessor completion mutex |
| **E4** | `Backend/src/services/batchService.ts` | `offerNextBatch`: Concurrency-safe workstation allocation |

---

## 6. Review 1 Evaluation Q&A Defense Guide

### Q1: How did you implement Layered Architecture?
> **Answer**: Our backend is split into four strict layers:
> 1. **Presentation Layer**: Express routes and controllers handle HTTP parameters, authenticated user extraction, and response formatting.
> 2. **Business Logic Layer**: Service classes (`MaterialOrderService`, `ProductionPlanService`, `BatchService`) enforce business rules, state machines, and calculations.
> 3. **Data Access Layer**: Prisma Client singleton abstracts SQL queries into typed calls and defines atomic transaction boundaries.
> 4. **Database Layer**: PostgreSQL on Neon maintains 12 relational tables with foreign keys and compound unique constraints.
> Controllers never execute database queries directly, and services never touch HTTP response objects.

### Q2: What is the role of Engine 3 (DSA + OOP) in Review 1?
> **Answer**: E3 provides:
> 1. **OOP Domain Modeling**: Services are implemented as encapsulated classes with typed parameter objects and strict method visibility.
> 2. **FIFO Workstation Queue**: `BatchService.getStageQueue` filters eligible batches and orders them by arrival, while `offerNextBatch` dequeues and assigns work to free workstations.
> 3. **Material Readiness Algorithm**: `ProductionPlanService.createPlan` aggregates verified stock, subtracts active allocations, and validates that sufficient material exists before permitting a production plan.
> 4. **Sequential DAG Traversal**: Index-based array lookup ensures stages progress in the exact order $\text{Cutting} \to \text{Stitching} \to \text{Embroidery} \to \text{Finishing}$.

### Q3: What is the role of Engine 4 (OS + DMS) in Review 1?
> **Answer**: E4 handles process synchronization and state safety:
> 1. **Finite State Machine**: Orders strictly follow $\text{Pending} \to \text{Ordered} \to \text{Received} \to \text{Verified}$. Illegal transitions are blocked.
> 2. **Prerequisite Gating**: An order cannot be verified if the delivery receipt indicates `Damaged` material. Similarly, a production stage cannot start until its predecessor stage is `Completed`.
> 3. **Concurrency Control**: Multi-record operations use Prisma transactions to prevent race conditions such as duplicate workstation assignments or over-allocation of plan capacity.
