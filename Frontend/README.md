# Prabhat Creations — Garment Manufacturing System
**Four-Engine Architecture: Phase 1 (Web Interface & Role Routing — E1)**

This project implements **Phase 1** of the Garment Manufacturing System as specified in the team project guide. It provides a clean, responsive landing page, dynamic role directory, and prototype login workstation for evaluation.

---

## 🏭 Phase 1 Objectives & Deliverables

- **Branding & Logo**: Integrated the official **Prabhat Creations** logo and aesthetic matching the factory identity.
- **Human-Crafted, Professional UI**: Designed with clean typography, clear information hierarchy, and natural garment-industry styling (no over-the-top AI buzzwords or neon gimmicks).
- **Centralized Role Configuration (`src/roles.js`)**:
  - The 5 factory operational roles live in one central data structure:
    1. **Admin**: Manages users, roles and system settings
    2. **General Manager**: Creates production plans and batches, sets priorities, views schedules
    3. **Production Supervisor**: Updates stage status on the floor (Cutting, Stitching, Finishing, Packing)
    4. **Quality Inspector**: Records inspection results against a batch
    5. **Sales Manager**: Manages material stock and responds to replenishment requests
  - Role cards are dynamically generated from `roles.js`.
- **Complete Route Architecture (React Router)**:
  - `/` — Landing Page with Navbar, Hero, "What the System Does" (Features), "How It Works" (Order to Packing flow), and Footer.
  - `/signin` — Role Selection directory displaying the 5 role cards with allowed capabilities.
  - `/login/:role` — Dedicated workstation sign-in form showing the active role, prefill test credentials option, verification notice, and navigation back to role selection.
  - Clicking the **Logo** returns to the landing page (`/`) at all times.

---

## 📂 Project Structure

```
d:/IMP_MINIPROJECT/
├── index.html                 # HTML shell with Google Inter font & favicon
├── package.json               # React 19, React Router v7, Vite
├── public/
│   └── prabhat_logo.png       # Prabhat Creations brand logo
├── src/
│   ├── assets/
│   │   └── prabhat_logo.png
│   ├── components/
│   │   ├── Navbar.jsx         # Sticky navigation with logo, anchors, & Sign In action
│   │   ├── Hero.jsx           # System description, quick metrics, & 4-engine overview
│   │   ├── Features.jsx       # "What the System Does" (E1 to E4 capabilities)
│   │   ├── HowItWorks.jsx     # 5-stage sequential flow strip (Order to Packing)
│   │   ├── RoleCard.jsx       # Reusable card component for factory roles
│   │   ├── RoleSelect.jsx     # Dynamic 5-role directory (/signin)
│   │   ├── LoginForm.jsx      # Workstation sign-in with active role indicator (/login/:role)
│   │   ├── LandingPage.jsx    # Landing page layout assembly
│   │   └── Footer.jsx         # Footer with team credits and prototype info
│   ├── roles.js               # Single source of truth for the 5 factory roles
│   ├── index.css              # Clean, responsive CSS stylesheet
│   ├── App.jsx                # Router setup & layout
│   └── main.jsx               # React entry point
└── README.md
```

---

## 🚀 How to Run the Application

### 1. Development Server
```bash
npm install
npm run dev
```
Open **[http://localhost:5173/](http://localhost:5173/)** in your browser.

### 2. Production Build
```bash
npm run build
npm run preview
```

---

## 📋 What "Done" Looks Like (Phase 1 Checklist)
- [x] Landing page loads cleanly on laptop and mobile screens.
- [x] Clicking **Sign In** navigates to `/signin` and shows exactly the 5 role cards.
- [x] Clicking any role card navigates to `/login/:role` displaying that role's name and scope.
- [x] A **Back** button returns to the role screen (`/signin`).
- [x] Clicking the **Prabhat Creations logo** in the header returns to the landing page (`/`).
- [x] Zero external backend/database dependency required for Phase 1. Ready for Phase 2 (Database schema & seed scripts).
