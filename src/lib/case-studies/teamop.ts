import type { CaseStudyData } from "@/components/case-study/types";

export const teamop: CaseStudyData = {
  title: "TeamOp",
  tagline: "Equipment requests and approvals, one workspace per company.",
  summary:
    "A multi-tenant SaaS platform that helps small technology companies manage employee equipment requests, approvals, and internal operations inside a centralized workspace — built on organization-level data isolation, role-based access control, and server-enforced subscription limits.",

  role: "Full-stack developer. I designed the multi-tenant architecture and authorization model, built the equipment request and approval workflow, implemented role-based access and subscription entitlements, and deployed the platform on Azure.",

  platforms: ["Web", "React", "TypeScript", "Azure"],

  liveUrl: "https://teamopfn21002.z22.web.core.windows.net/",

  problem: {
    body: [
      "In small companies, equipment requests live everywhere and nowhere: a chat message here, an email thread there, a spreadsheet nobody updates. Managers lose track of who asked for what, employees have no visibility into whether their request was approved, and there is no reliable record of decisions.",
      "Building the fix as a SaaS product adds a harder problem underneath the workflow. Every company on the platform must be completely isolated from every other company. A bug that lets one organization see or act on another organization's requests, employees, or billing state is a trust-destroying security failure.",
      "The same applies inside a workspace: an employee must never be able to approve their own request, and a free-plan workspace must not be able to use paid-plan capacity just by asking the API nicely. The challenge was a simple approval workflow on the surface, and an authorization model underneath that treats the client as untrusted.",
    ],
  },

  solution: {
    intro:
      "A structured approval workflow on a foundation built for isolation.",
    body: "TeamOp gives each organization a private workspace. Owners invite employees and assign roles, employees submit equipment requests with a reason and priority, managers approve or reject them with a note, and every decision lands in a centralized activity history. The shared foundation of organizations, memberships, permissions, and approval workflows lets additional capabilities — PTO management, asset tracking, departments, multi-step approvals — extend the same model instead of being bolted on.",
    features: [
      "Private organization workspaces with invitations and membership management",
      "Equipment request submission with reason and priority",
      "Manager approval and rejection workflow with decision notes",
      "Request status tracking and complete activity timeline",
      "Four-role access model: platform operator, owner/admin, manager, employee",
      "Subscription plans with server-enforced limits and feature entitlements",
    ],
  },

  systems: [
    {
      number: "01",
      title: "Multi-tenancy and organization isolation",
      description:
        "Every record belongs to an organization, and every database query is scoped to the authenticated organization. Membership is resolved from trusted server-side records — never from organization IDs, roles, or subscription data supplied by the client — making tenant isolation a property of the data-access layer rather than something each endpoint has to remember to check.",
      features: [
        "Organization-scoped data access",
        "Server-resolved membership and roles",
        "Client-supplied tenant data never trusted",
        "Isolation verifiable through automated tests",
      ],
    },
    {
      number: "02",
      title: "Role-based access control",
      description:
        "Four roles separate platform operation from workspace administration, approvals, and everyday employee use. The platform operator oversees organizations, plans, and account status with audited actions; owners/admins manage settings, billing, invitations, and roles; managers review assigned requests; employees submit requests and track their own history. Permissions are enforced on the server for every action.",
      features: [
        "Platform operator, owner/admin, manager, and employee roles",
        "Server-enforced permissions on every action",
        "Secure invitation and membership management",
        "Audited platform-level actions",
      ],
    },
    {
      number: "03",
      title: "Approval workflow and activity history",
      description:
        "Employees submit equipment requests with a reason and priority. Managers approve or reject with an optional note, and employees follow the decision and full status timeline without chasing anyone over chat. Important organizational actions are recorded in a centralized activity history, so decisions stay traceable after the fact.",
      features: [
        "Structured request lifecycle",
        "Approve or reject with decision notes",
        "Employee-facing status tracking",
        "Centralized activity timeline",
      ],
    },
    {
      number: "04",
      title: "Subscription plans and entitlements",
      description:
        "Three tiers — Basic (free, up to 15 employees), Pro ($39/month, up to 50), and Pro+ ($99/month, up to 150) — gate capacity and features such as PTO requests, asset tracking, multi-step approvals, departments, and the audit log. Limits and entitlements are enforced at the application and database layers, not just hidden in the UI, so a workspace cannot exceed its plan by calling the API directly.",
      features: [
        "Server- and database-enforced limits",
        "Feature entitlements per plan",
        "Employee-capacity limits per tier",
        "Upcoming capabilities surfaced in-product",
      ],
    },
  ],

  differentiators: [
    {
      title: "The client is never trusted",
      icon: "Shield",
      body: "Authentication tokens are verified on the server, membership and roles are resolved from server-side records, and organization IDs or subscription claims from the client are ignored. Authorization decisions happen where they cannot be tampered with.",
    },
    {
      title: "Isolation is testable, not assumed",
      icon: "Jest",
      body: "Authorization boundaries and tenant isolation are designed to be verified through automated tests, so one company being unable to see another company's data is a checked property, not a hope.",
    },
    {
      title: "One foundation, many workflows",
      icon: "Layers",
      body: "Organizations, memberships, permissions, and approvals form a shared core. PTO management, asset tracking, and departments extend the same model rather than duplicating it.",
    },
    {
      title: "Business rules enforced in depth",
      icon: "Code",
      body: "Subscription limits and feature entitlements are checked at the application and database layers, so plan boundaries hold even against direct API calls.",
    },
  ],

  architecture: [
    {
      label: "Frontend",
      sublabel: "React · TypeScript · Vite",
      icon: "React",
    },
    {
      label: "Authentication",
      sublabel: "Clerk · Verified tokens",
      icon: "Clerk",
    },
    {
      label: "Backend API",
      sublabel: "Node.js · TypeScript · Azure",
      icon: "TypeScript",
    },
    {
      label: "Authorization",
      sublabel: "Org scope · RBAC · Plans",
      icon: "Shield",
    },
    {
      label: "Database",
      sublabel: "PostgreSQL · Drizzle ORM",
      icon: "PostgreSQL",
    },
  ],

  stack: [
    { name: "React", sublabel: "Frontend", icon: "React" },
    { name: "TypeScript", icon: "TypeScript" },
    { name: "Vite", sublabel: "Build tooling", icon: "Code" },
    { name: "Node.js", sublabel: "REST API", icon: "Code" },
    { name: "Clerk", sublabel: "Authentication", icon: "Clerk" },
    { name: "PostgreSQL", sublabel: "Aiven", icon: "PostgreSQL" },
    { name: "Drizzle ORM", sublabel: "Data access", icon: "Layers" },
    { name: "Zod", sublabel: "Validation", icon: "Shield" },
    { name: "Azure", sublabel: "Static Web Apps · Functions", icon: "AWS" },
    { name: "GitHub Actions", sublabel: "CI/CD", icon: "GitHubActions" },
  ],

  highlights: [
    "Designed a multi-tenant architecture with organization-level data isolation enforced in the data-access layer.",
    "Implemented a four-role RBAC model with server-enforced permissions for platform, workspace, approval, and employee actions.",
    "Built the equipment request lifecycle: submission with reason and priority, manager review, approve/reject with notes, and employee status tracking.",
    "Enforced subscription employee limits and feature entitlements at the application and database layers.",
    "Validated all incoming request bodies and query parameters with Zod.",
    "Recorded important organizational actions in a centralized activity history, with platform actions audited.",
    "Kept credentials and secrets out of source control using Azure Key Vault and Application Settings.",
    "Structured the backend as modular services with explicit authorization boundaries and automated authorization and tenant-isolation tests.",
  ],

  delivery: [
    {
      title: "Multi-tenant architecture",
      description:
        "Organization-scoped data access with membership and roles resolved from trusted server-side records, so tenant isolation holds regardless of what the client sends.",
    },
    {
      title: "Authorization and roles",
      description:
        "Four-role permission model enforced on the server for every action, from platform operation down to individual employee requests.",
    },
    {
      title: "Approval workflow",
      description:
        "Structured equipment request lifecycle with manager decisions, notes, status tracking, and a complete activity timeline.",
    },
    {
      title: "Subscription entitlements",
      description:
        "Plan capacity and feature gates enforced at the application and database layers across Basic, Pro, and Pro+ tiers.",
    },
    {
      title: "Azure deployment",
      description:
        "Frontend on Azure Static Web Apps, API on Azure Functions / App Service, secrets in Key Vault, monitoring through Application Insights, CI/CD with GitHub Actions.",
    },
    {
      title: "Automated verification",
      description:
        "Authorization boundaries and tenant isolation covered by automated tests, with independently testable business workflows.",
    },
  ],

  result: {
    status: "Live multi-tenant SaaS platform",
    body: "TeamOp centralizes equipment requests, approvals, and organization management in one workspace, replacing scattered emails, chats, and spreadsheets with a structured workflow and a complete decision record. It demonstrates production-grade SaaS engineering: tenant isolation, role-based authorization, server-enforced business rules, and a modular architecture additional operational workflows can extend.",
    metric: {
      value: "4",
      label: "distinct role permission levels",
    },
  },

  takeaway:
    "TeamOp is where I focused on the engineering that makes SaaS trustworthy: never trusting the client, isolating tenants at the data layer, enforcing permissions and plan limits on the server, and making those guarantees verifiable through tests. The equipment workflow is the visible product; the authorization model underneath is the point.",
};
