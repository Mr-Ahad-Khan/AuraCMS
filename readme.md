# AuraCMS — MERN Stack Content Management Platform

A robust, decoupled, full-stack Content Management Platform built using the MERN stack (MongoDB, Express, React, Node.js) in pure JavaScript. AuraCMS features role-based access control (RBAC), automatic URL slug generation, search, pagination, and a streamlined editorial dashboard.

---

## 🚀 Quick Start & Seed Credentials

For development, testing, and grading purposes, the database is pre-configured (or can be seeded) with the following built-in user accounts representing different tiers of the RBAC system:

| Role       | Username           | Email                         | Password      | Permissions                                               |
| :--------- | :----------------- | :---------------------------- | :------------ | :-------------------------------------------------------- |
| **Admin**  | `kaelen.vane`      | `kaelen.vane@auracms.com`     | `password123` | Full system access, manage all posts, delete any content. |
| **Editor** | `aeliana.sterling` | `aeliana.sterling@auracms.io` | `password123` | Create, read, and update their own posts.                 |
| **Viewer** | `cyrus.thorne`     | `cyrus.thorne@auracms.net`    | `password123` | Read-only access to published content.                    |

---

## 🛠️ Features

- **Decoupled Architecture:** React SPA powered by Vite on the frontend; Express/Node.js REST API on the backend.
- **Role-Based Access Control (RBAC):** Strict endpoint protection using custom middleware enforcing Admin, Editor, and Viewer privileges.
- **Dynamic Content Engine:** Automated URL slugification via Mongoose hooks, pagination, and regex-based text search.
- **Secure Auth:** JWT authentication with secure HTTP-only cookies and bcrypt password hashing.
- **Defensive Error Handling:** Centralized Express error interceptor providing clean payloads to the client and detailed logs in development.

---

## 📁 Repository Structure

```text
auracms/
├── server/                 # Node.js + Express Backend
│   ├── config/             # DB connection & environment tuning
│   ├── controllers/        # Request handlers & business logic
│   ├── middleware/         # Auth, RBAC, and central error parsing
│   ├── models/             # Mongoose schemas (User, Post)
│   ├── routes/             # REST API endpoint mappings
│   └── server.js           # App entry point
│
└── client/                 # React + Vite Frontend
    ├── src/
    │   ├── components/     # UI Building blocks & Protected Route wrappers
    │   ├── context/        # AuthContext for global session state
    │   ├── pages/          # Dashboard, Login, and Editor views
    │   ├── services/       # Axios API layer
    │   └── App.jsx         # App routing and entry
```
