# NovaHomo Internal Enterprise Chat & Access Management Platform

A role-governed internal communication system with **strictly separated Admin Command Dashboard** and **User Chat Terminal**, featuring login hours tracking, employee de-activation controls, group governance, and direct employee-to-admin communication.

---

## 🏛️ System Architecture: Two Distinct Portals

### 1. 🛡️ Admin Command Dashboard (`AdminDashboard`)
*Accessible exclusively to organization administrators / main candidates.*

* **🏢 Group Formation & Governance ("there only, i will add groups")**:
  - Add and form new Public channels or Private restricted groups.
  - Interactive member picker: search by name, filter by department, select who needs to be in each group, and designate group co-admins.
  - Manage group rosters: Add new members or delete members from existing groups.
* **👥 Member Management & Add User Admin**:
  - Enroll new organization members with custom shift hours and departments.
  - Option to directly designate and enroll a user as **👑 Org Admin**.
  - Promote any existing member to Admin with instant privilege elevation.
* **📅 Login Hours & Attendance Calendar**:
  - Interactive monthly calendar with daily attendance indicators (Active, Completed Shift, Overtime, Short).
  - Metrics: Total Monthly Hours Logged, Average Daily Hours, and Live Active Personnel.
  - Session details table: Check-in / login time, logout time, hours worked, device type, IP address, and office location.
  - Member filter: View overall company hours or isolate an individual employee's calendar.
* **⛔ Member De-activation Control ("only that one de activation there")**:
  - 1-click **De-activate** button on any employee record to suspend their account.
  - De-activated members are immediately blocked from sending messages in the chat terminal.
  - 1-click **Re-activate** button to restore permissions.
* **💬 Admin Live Chat Console**:
  - Dedicated chat terminal inside the Admin portal to monitor and reply to messages from employees.
* **📋 Candidate Access Requests**:
  - 1-click Approve / Reject for incoming candidate permissions.
* **🛡️ Security Audit Trail**:
  - Timestamped immutable records of group creations, deactivations, enrolments, and role changes.

---

### 2. 💬 Employee Chat Terminal (`UserChatTerminal`)
*Clean, distraction-free communication portal for standard employees.*

* **🚨 "Chat to Admin" Hotline (Direct Priority Line)**:
  - Prominent pinned button at the top of the sidebar allowing any user to deploy a direct conversation with the Organization Admin (`Sarah Chen` / `Marcus Vance`) in 1 click.
* **Permitted Channels & Groups**:
  - Displays public company channels (`#general`, `#announcements`, `#design-system`).
  - Displays private groups only if the employee has been explicitly permitted by the Admin.
  - No administrative clutter (no group creation, deletion, or deactivation buttons).
* **Direct Messages**:
  - 1-on-1 conversations with teammates across departments.
* **Personal Shift & Login Status**:
  - Displays current shift schedule and active connection status.

---

### 3. ⚡ Dual Portal Switcher & Live Persona Tester (Header)

* **Dual Portal Toggle**: Seamlessly toggle between **[🛡️ Admin Dashboard]** and **[💬 User Chat Terminal]**.
* **Live Persona Switcher**: Switch instantly between:
  - `Sarah Chen` (CTO & Super Admin / Main Candidate)
  - `Marcus Vance` (VP of Operations & Admin)
  - `Priya Patel` (Design Lead & Moderator)
  - `David Kim` (Backend Architect & Moderator)
  - `Elena Rostova` (HR Lead & Member)
  - `Liam Johnson` (Frontend Engineer & Member)
  - `Amina Al-Mansoor` (Marketing Lead & Member)
  - `Jordan Lee` (Candidate - Awaiting Admin permit)

---

## 🏃 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Application
```bash
npm run dev
```
Open your browser to `http://localhost:5173`.

### 3. Build for Production
```bash
npm run build
```
The production bundle compiles into `dist/`.
