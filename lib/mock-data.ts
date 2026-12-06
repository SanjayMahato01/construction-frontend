export type Role = "SUPER_ADMIN" | "ORG_ADMIN" | "PROJECT_MANAGER" | "SITE_ENGINEER" | "CONTRACTOR";

export interface Organization {
  id: string;
  name: string;
  industry: string;
  logo: string;
  projectsCount: number;
  usersCount: number;
  location: string;
}

export interface User {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
}

export const organizations: Organization[] = [
  { id: "org1", name: "BuildRight Constructions", industry: "Infrastructure", logo: "BR", projectsCount: 12, usersCount: 45, location: "Mumbai, India" },
  { id: "org2", name: "SkyHigh Developers", industry: "Commercial Real Estate", logo: "SH", projectsCount: 8, usersCount: 32, location: "Bangalore, India" },
  { id: "org3", name: "UrbanBuild Group", industry: "Residential", logo: "UB", projectsCount: 15, usersCount: 67, location: "Delhi, India" },
  { id: "org4", name: "GreenSpace Infra", industry: "Green Building", logo: "GS", projectsCount: 6, usersCount: 21, location: "Pune, India" },
];

export const users: User[] = [
  { id: "u1", organizationId: "org1", name: "Rajesh Kumar", email: "rajesh@buildright.com", role: "ORG_ADMIN", avatar: "RK" },
  { id: "u2", organizationId: "org1", name: "Priya Sharma", email: "priya@buildright.com", role: "PROJECT_MANAGER", avatar: "PS" },
  { id: "u3", organizationId: "org1", name: "Amit Patel", email: "amit@buildright.com", role: "SITE_ENGINEER", avatar: "AP" },
  { id: "u4", organizationId: "org2", name: "Sneha Reddy", email: "sneha@skyhigh.com", role: "ORG_ADMIN", avatar: "SR" },
  { id: "u5", organizationId: "org2", name: "Vikram Singh", email: "vikram@skyhigh.com", role: "PROJECT_MANAGER", avatar: "VS" },
  { id: "u6", organizationId: "org3", name: "Anjali Verma", email: "anjali@urbanbuild.com", role: "ORG_ADMIN", avatar: "AV" },
  { id: "u7", organizationId: "org3", name: "Rohit Mehta", email: "rohit@urbanbuild.com", role: "SITE_ENGINEER", avatar: "RM" },
];

export const superAdmin: User = {
  id: "sa1", organizationId: "none", name: "Super Admin", email: "super@platform.com", role: "SUPER_ADMIN", avatar: "SA",
};

export const projects = [
  { id: "p1", organizationId: "org1", name: "Skyline Tower", location: "Andheri, Mumbai", budget: 12000000, spent: 7200000, progress: 65, status: "active", startDate: "2026-01-15", endDate: "2026-12-20", manager: "Priya Sharma" },
  { id: "p2", organizationId: "org1", name: "Green Valley Apartments", location: "Powai, Mumbai", budget: 8500000, spent: 3400000, progress: 40, status: "active", startDate: "2026-03-01", endDate: "2027-02-15", manager: "Priya Sharma" },
  { id: "p3", organizationId: "org1", name: "Metro Station Phase 2", location: "Thane", budget: 25000000, spent: 19000000, progress: 78, status: "active", startDate: "2025-06-01", endDate: "2026-11-30", manager: "Priya Sharma" },
  { id: "p4", organizationId: "org1", name: "Riverside Mall", location: "Navi Mumbai", budget: 18000000, spent: 15300000, progress: 85, status: "delayed", startDate: "2025-04-10", endDate: "2026-10-01", manager: "Priya Sharma" },
  { id: "p5", organizationId: "org1", name: "Tech Park Block C", location: "Pune", budget: 9500000, spent: 2800000, progress: 30, status: "active", startDate: "2026-05-01", endDate: "2027-04-30", manager: "Priya Sharma" },
];

export const tasks = [
  { id: "t1", projectId: "p1", title: "Foundation excavation", status: "done", priority: "high", assignee: "Amit Patel", dueDate: "2026-02-10" },
  { id: "t2", projectId: "p1", title: "Rebar installation - Block A", status: "in_progress", priority: "high", assignee: "Amit Patel", dueDate: "2026-03-15" },
  { id: "t3", projectId: "p1", title: "Concrete pour - Level 1", status: "todo", priority: "medium", assignee: "Amit Patel", dueDate: "2026-03-25" },
  { id: "t4", projectId: "p1", title: "Electrical conduit layout", status: "todo", priority: "low", assignee: "Amit Patel", dueDate: "2026-04-05" },
  { id: "t5", projectId: "p1", title: "HVAC ducting design", status: "review", priority: "medium", assignee: "Amit Patel", dueDate: "2026-04-10" },
  { id: "t6", projectId: "p2", title: "Site survey", status: "done", priority: "high", assignee: "Amit Patel", dueDate: "2026-03-05" },
  { id: "t7", projectId: "p2", title: "Boundary wall construction", status: "in_progress", priority: "medium", assignee: "Amit Patel", dueDate: "2026-04-01" },
];

export const contractors = [
  { id: "c1", organizationId: "org1", name: "Sharma Constructions", company: "Sharma & Sons", contact: "+91 98765 43210", projects: 3, status: "active", rating: 4.5 },
  { id: "c2", organizationId: "org1", name: "Singh Steel Works", company: "SSW Pvt Ltd", contact: "+91 98765 43211", projects: 2, status: "active", rating: 4.2 },
  { id: "c3", organizationId: "org1", name: "Mehta Plumbing", company: "Mehta Services", contact: "+91 98765 43212", projects: 1, status: "inactive", rating: 3.8 },
  { id: "c4", organizationId: "org1", name: "Apex Electricals", company: "Apex Corp", contact: "+91 98765 43213", projects: 4, status: "active", rating: 4.7 },
  { id: "c5", organizationId: "org1", name: "Patel Carpentry", company: "Patel Woodworks", contact: "+91 98765 43214", projects: 2, status: "active", rating: 4.0 },
];

export const inventoryItems = [
  { id: "i1", organizationId: "org1", name: "Cement (OPC 53)", unit: "bags", total: 5000, available: 3200, reserved: 800, consumed: 1000 },
  { id: "i2", organizationId: "org1", name: "Steel Rebars 12mm", unit: "tons", total: 250, available: 180, reserved: 40, consumed: 30 },
  { id: "i3", organizationId: "org1", name: "River Sand", unit: "cubic ft", total: 10000, available: 6500, reserved: 1500, consumed: 2000 },
  { id: "i4", organizationId: "org1", name: "Red Bricks", unit: "pieces", total: 50000, available: 32000, reserved: 8000, consumed: 10000 },
  { id: "i5", organizationId: "org1", name: "Concrete Blocks", unit: "pieces", total: 20000, available: 14000, reserved: 3000, consumed: 3000 },
];

export const materialRequests = [
  { id: "mr1", itemId: "i1", item: "Cement (OPC 53)", quantity: 200, unit: "bags", project: "Skyline Tower", requestedBy: "Amit Patel", status: "pending", date: "2026-12-05" },
  { id: "mr2", itemId: "i2", item: "Steel Rebars 12mm", quantity: 15, unit: "tons", project: "Green Valley", requestedBy: "Amit Patel", status: "approved", date: "2026-12-04" },
  { id: "mr3", itemId: "i3", item: "River Sand", quantity: 500, unit: "cubic ft", project: "Metro Station", requestedBy: "Amit Patel", status: "pending", date: "2026-12-05" },
  { id: "mr4", itemId: "i4", item: "Red Bricks", quantity: 2000, unit: "pieces", project: "Riverside Mall", requestedBy: "Amit Patel", status: "rejected", date: "2026-12-03" },
];

export const approvals = [
  { id: "a1", type: "Material Request", resource: "Cement for Skyline Tower", requester: "Amit Patel", status: "pending", stage: "Manager Review", date: "2026-12-05" },
  { id: "a2", type: "Invoice", resource: "INV-2026-045 - Sharma Constructions", requester: "Sharma Constructions", status: "pending", stage: "Finance Review", date: "2026-12-04" },
  { id: "a3", type: "Milestone", resource: "Foundation Complete - Metro Station", requester: "Amit Patel", status: "approved", stage: "Completed", date: "2026-12-02" },
  { id: "a4", type: "Material Request", resource: "Sand for Metro Station", requester: "Amit Patel", status: "pending", stage: "Manager Review", date: "2026-12-05" },
  { id: "a5", type: "Invoice", resource: "INV-2026-044 - Apex Electricals", requester: "Apex Electricals", status: "rejected", stage: "Finance Review", date: "2026-12-01" },
];

export const dashboardStats = {
  totalProjects: 10,
  activeSites: 8,
  contractors: 20,
  pendingTasks: 42,
  delayedMilestones: 3,
  materialRequests: 12,
  estimatedBudget: 72500000,
  actualExpenses: 47900000,
  overallProgress: 68,
};

export const budgetChartData = [
  { name: "Skyline Tower", estimated: 120, actual: 72 },
  { name: "Green Valley", estimated: 85, actual: 34 },
  { name: "Metro Station", estimated: 250, actual: 190 },
  { name: "Riverside Mall", estimated: 180, actual: 153 },
  { name: "Tech Park", estimated: 95, actual: 28 },
];

export const progressChartData = [
  { name: "Skyline", progress: 65 },
  { name: "Green Valley", progress: 40 },
  { name: "Metro", progress: 78 },
  { name: "Riverside", progress: 85 },
  { name: "Tech Park", progress: 30 },
];

export const taskStatusData = [
  { name: "Todo", value: 24, color: "#94a3b8" },
  { name: "In Progress", value: 12, color: "#3b82f6" },
  { name: "Review", value: 6, color: "#f59e0b" },
  { name: "Done", value: 58, color: "#22c55e" },
];

export type NotificationType =
  | "TASK_ASSIGNED"
  | "TASK_STATUS_CHANGED"
  | "TASK_COMMENT_ADDED"
  | "MILESTONE_DUE_SOON"
  | "MILESTONE_COMPLETED"
  | "MATERIAL_REQUEST_SUBMITTED"
  | "MATERIAL_REQUEST_APPROVED"
  | "MATERIAL_REQUEST_REJECTED"
  | "INVOICE_SUBMITTED"
  | "INVOICE_APPROVED"
  | "INVOICE_REJECTED"
  | "APPROVAL_REQUIRED"
  | "CONTRACTOR_ASSIGNED"
  | "PROJECT_MEMBER_ADDED";

export interface Notification {
  id: string;
  organizationId: string;
  userId: string;            // recipient
  type: NotificationType;
  title: string;
  body?: string;
  resourceType?: "task" | "project" | "milestone" | "material_request" | "invoice" | "approval" | "contractor" | "user";
  resourceId?: string;
  href?: string;             // deep link
  read: boolean;
  createdAt: string;         // ISO timestamp
  actorName?: string;
  actorAvatar?: string;
}

export const notifications: Notification[] = [
  {
    id: "n1",
    organizationId: "org1",
    userId: "u2",
    type: "TASK_ASSIGNED",
    title: "New task assigned to you",
    body: "Amit Patel assigned you: “Rebar installation – Block A”",
    resourceType: "task",
    resourceId: "t2",
    href: "/tasks",
    read: false,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    actorName: "Amit Patel",
    actorAvatar: "AP",
  },
  {
    id: "n2",
    organizationId: "org1",
    userId: "u2",
    type: "MATERIAL_REQUEST_SUBMITTED",
    title: "Material request pending approval",
    body: "200 bags of Cement (OPC 53) for Skyline Tower",
    resourceType: "material_request",
    resourceId: "mr1",
    href: "/approvals",
    read: false,
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    actorName: "Amit Patel",
    actorAvatar: "AP",
  },
  {
    id: "n3",
    organizationId: "org1",
    userId: "u2",
    type: "INVOICE_SUBMITTED",
    title: "Invoice awaiting review",
    body: "INV-2026-045 from Sharma Constructions — ₹4,50,000",
    resourceType: "invoice",
    resourceId: "inv45",
    href: "/approvals",
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    actorName: "Sharma Constructions",
    actorAvatar: "SC",
  },
  {
    id: "n4",
    organizationId: "org1",
    userId: "u2",
    type: "MILESTONE_DUE_SOON",
    title: "Milestone due in 2 days",
    body: "“Foundation complete” for Metro Station Phase 2",
    resourceType: "milestone",
    resourceId: "m3",
    href: "/projects",
    read: true,
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "n5",
    organizationId: "org1",
    userId: "u2",
    type: "TASK_STATUS_CHANGED",
    title: "Task moved to Review",
    body: "Amit Patel moved “HVAC ducting design” to Review",
    resourceType: "task",
    resourceId: "t5",
    href: "/tasks",
    read: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    actorName: "Amit Patel",
    actorAvatar: "AP",
  },
  {
    id: "n6",
    organizationId: "org1",
    userId: "u2",
    type: "MATERIAL_REQUEST_APPROVED",
    title: "Your material request was approved",
    body: "Steel Rebars 12mm (15 tons) for Green Valley",
    resourceType: "material_request",
    resourceId: "mr2",
    href: "/inventory",
    read: true,
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "n7",
    organizationId: "org1",
    userId: "u3",
    type: "TASK_ASSIGNED",
    title: "New task assigned to you",
    body: "Priya Sharma assigned you: “Electrical conduit layout”",
    resourceType: "task",
    resourceId: "t4",
    href: "/tasks",
    read: false,
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    actorName: "Priya Sharma",
    actorAvatar: "PS",
  },
  {
    id: "n8",
    organizationId: "org1",
    userId: "u3",
    type: "MATERIAL_REQUEST_REJECTED",
    title: "Material request rejected",
    body: "Red Bricks (2000 pieces) for Riverside Mall",
    resourceType: "material_request",
    resourceId: "mr4",
    href: "/inventory",
    read: true,
    createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
  },
];

// ===== INVOICES =====
export interface Invoice {
  id: string;
  organizationId: string;
  contractorId: string;
  contractorName: string;
  projectId: string;
  projectName: string;
  invoiceNumber: string;
  amount: number;
  status: "pending" | "approved" | "rejected" | "paid";
  submittedAt: string;
  dueDate?: string;
  description?: string;
  documentId?: string;
}

export const invoices: Invoice[] = [
  { id: "inv1", organizationId: "org1", contractorId: "c1", contractorName: "Sharma Constructions", projectId: "p1", projectName: "Skyline Tower", invoiceNumber: "INV-2026-045", amount: 450000, status: "pending", submittedAt: "2026-12-04", dueDate: "2026-12-20", description: "Foundation concrete work - Phase 1" },
  { id: "inv2", organizationId: "org1", contractorId: "c4", contractorName: "Apex Electricals", projectId: "p3", projectName: "Metro Station Phase 2", invoiceNumber: "INV-2026-044", amount: 280000, status: "rejected", submittedAt: "2026-12-01", description: "Electrical wiring - Block B" },
  { id: "inv3", organizationId: "org1", contractorId: "c2", contractorName: "Singh Steel Works", projectId: "p1", projectName: "Skyline Tower", invoiceNumber: "INV-2026-043", amount: 620000, status: "approved", submittedAt: "2026-11-28", description: "Steel rebars supply - 40 tons" },
  { id: "inv4", organizationId: "org1", contractorId: "c1", contractorName: "Sharma Constructions", projectId: "p2", projectName: "Green Valley Apartments", invoiceNumber: "INV-2026-042", amount: 340000, status: "paid", submittedAt: "2026-11-20", description: "Boundary wall construction" },
  { id: "inv5", organizationId: "org1", contractorId: "c5", contractorName: "Patel Carpentry", projectId: "p4", projectName: "Riverside Mall", invoiceNumber: "INV-2026-041", amount: 175000, status: "approved", submittedAt: "2026-11-15", description: "Interior woodwork - Lobby" },
  { id: "inv6", organizationId: "org1", contractorId: "c3", contractorName: "Mehta Plumbing", projectId: "p5", projectName: "Tech Park Block C", invoiceNumber: "INV-2026-040", amount: 92000, status: "pending", submittedAt: "2026-12-05", description: "Plumbing rough-in - Floor 1" },
];

// ===== EXPENSES =====
export interface Expense {
  id: string;
  organizationId: string;
  projectId: string;
  projectName: string;
  category: "material" | "contractor" | "equipment" | "labor" | "transport" | "permit" | "misc";
  amount: number;
  sourceType?: "invoice" | "material_request" | "manual";
  sourceId?: string;
  createdBy: string;
  createdByName: string;
  date: string;
  note?: string;
}

export const expenses: Expense[] = [
  { id: "e1", organizationId: "org1", projectId: "p1", projectName: "Skyline Tower", category: "material", amount: 720000, sourceType: "material_request", createdBy: "u3", createdByName: "Amit Patel", date: "2026-12-04", note: "Cement + steel delivery" },
  { id: "e2", organizationId: "org1", projectId: "p1", projectName: "Skyline Tower", category: "contractor", amount: 620000, sourceType: "invoice", sourceId: "inv3", createdBy: "u2", createdByName: "Priya Sharma", date: "2026-11-28", note: "INV-2026-043 Singh Steel" },
  { id: "e3", organizationId: "org1", projectId: "p2", projectName: "Green Valley Apartments", category: "labor", amount: 180000, createdBy: "u2", createdByName: "Priya Sharma", date: "2026-11-25", note: "November wages" },
  { id: "e4", organizationId: "org1", projectId: "p3", projectName: "Metro Station Phase 2", category: "equipment", amount: 340000, createdBy: "u2", createdByName: "Priya Sharma", date: "2026-11-22", note: "Crane rental - 2 weeks" },
  { id: "e5", organizationId: "org1", projectId: "p4", projectName: "Riverside Mall", category: "permit", amount: 75000, createdBy: "u2", createdByName: "Priya Sharma", date: "2026-11-18", note: "Fire safety approval" },
  { id: "e6", organizationId: "org1", projectId: "p1", projectName: "Skyline Tower", category: "transport", amount: 28000, createdBy: "u3", createdByName: "Amit Patel", date: "2026-12-02", note: "Material transport - 3 trucks" },
  { id: "e7", organizationId: "org1", projectId: "p5", projectName: "Tech Park Block C", category: "material", amount: 450000, createdBy: "u2", createdByName: "Priya Sharma", date: "2026-12-01", note: "Foundation steel" },
  { id: "e8", organizationId: "org1", projectId: "p3", projectName: "Metro Station Phase 2", category: "misc", amount: 12000, createdBy: "u3", createdByName: "Amit Patel", date: "2026-11-30", note: "Site office supplies" },
];

// ===== ACTIVITY LOGS =====
export type AuditAction =
  | "PROJECT_CREATED"
  | "PROJECT_UPDATED"
  | "PROJECT_STATUS_CHANGED"
  | "PROJECT_DELETED"
  | "TASK_CREATED"
  | "TASK_UPDATED"
  | "TASK_STATUS_CHANGED"
  | "TASK_ASSIGNED"
  | "TASK_DELETED"
  | "MATERIAL_REQUEST_CREATED"
  | "MATERIAL_REQUEST_APPROVED"
  | "MATERIAL_REQUEST_REJECTED"
  | "ALLOCATION_CREATED"
  | "INVENTORY_UPDATED"
  | "APPROVAL_SUBMITTED"
  | "APPROVAL_APPROVED"
  | "APPROVAL_REJECTED"
  | "INVOICE_SUBMITTED"
  | "INVOICE_APPROVED"
  | "INVOICE_REJECTED"
  | "EXPENSE_CREATED"
  | "EXPENSE_APPROVED"
  | "MEMBER_ADDED"
  | "MEMBER_REMOVED"
  | "CONTRACTOR_ASSIGNED"
  | "CONTRACTOR_REMOVED"
  | "DOCUMENT_UPLOADED"
  | "DOCUMENT_DELETED"
  | "USER_LOGIN"
  | "USER_LOGOUT"
  | "USER_CREATED"
  | "USER_ROLE_CHANGED";

export interface ActivityLog {
  id: string;
  organizationId: string;
  actorId: string;
  actorName: string;
  actorAvatar: string;
  actorRole: string;
  action: AuditAction;
  resourceType: "project" | "task" | "material_request" | "approval" | "invoice" | "expense" | "member" | "contractor" | "document" | "user" | "inventory";
  resourceId: string;
  resourceLabel: string;   // human-readable, e.g. "Skyline Tower"
  metadata?: Record<string, any>;   // optional extras, e.g. { from: "todo", to: "in_progress" }
  createdAt: string;       // ISO timestamp
}

const minutesAgo = (n: number) => new Date(Date.now() - n * 60 * 1000).toISOString();

export const activityLogs: ActivityLog[] = [
  {
    id: "a1", organizationId: "org1", actorId: "u3", actorName: "Amit Patel", actorAvatar: "AP", actorRole: "SITE_ENGINEER",
    action: "TASK_STATUS_CHANGED", resourceType: "task", resourceId: "t2", resourceLabel: "Rebar installation – Block A",
    metadata: { from: "todo", to: "in_progress" }, createdAt: minutesAgo(3),
  },
  {
    id: "a2", organizationId: "org1", actorId: "u3", actorName: "Amit Patel", actorAvatar: "AP", actorRole: "SITE_ENGINEER",
    action: "MATERIAL_REQUEST_CREATED", resourceType: "material_request", resourceId: "mr1", resourceLabel: "Cement (OPC 53) — 200 bags",
    metadata: { project: "Skyline Tower", quantity: 200 }, createdAt: minutesAgo(12),
  },
  {
    id: "a3", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "APPROVAL_APPROVED", resourceType: "approval", resourceId: "a3", resourceLabel: "Foundation Complete – Metro Station",
    metadata: { comment: "Photos verified, milestone approved." }, createdAt: minutesAgo(45),
  },
  {
    id: "a4", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "TASK_ASSIGNED", resourceType: "task", resourceId: "t5", resourceLabel: "HVAC ducting design",
    metadata: { assignee: "Amit Patel" }, createdAt: minutesAgo(78),
  },
  {
    id: "a5", organizationId: "org1", actorId: "u1", actorName: "Rajesh Kumar", actorAvatar: "RK", actorRole: "ORG_ADMIN",
    action: "USER_CREATED", resourceType: "user", resourceId: "u3", resourceLabel: "Amit Patel",
    metadata: { role: "SITE_ENGINEER" }, createdAt: minutesAgo(120),
  },
  {
    id: "a6", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "INVOICE_APPROVED", resourceType: "invoice", resourceId: "inv3", resourceLabel: "INV-2026-043 — Singh Steel Works",
    metadata: { amount: 620000 }, createdAt: minutesAgo(180),
  },
  {
    id: "a7", organizationId: "org1", actorId: "u3", actorName: "Amit Patel", actorAvatar: "AP", actorRole: "SITE_ENGINEER",
    action: "DOCUMENT_UPLOADED", resourceType: "document", resourceId: "doc12", resourceLabel: "site-photo-foundation.jpg",
    metadata: { project: "Skyline Tower", size: "2.4 MB" }, createdAt: minutesAgo(240),
  },
  {
    id: "a8", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "MEMBER_ADDED", resourceType: "member", resourceId: "m1", resourceLabel: "Amit Patel → Skyline Tower",
    metadata: { projectRole: "Site Engineer" }, createdAt: minutesAgo(300),
  },
  {
    id: "a9", organizationId: "org1", actorId: "u3", actorName: "Amit Patel", actorAvatar: "AP", actorRole: "SITE_ENGINEER",
    action: "MATERIAL_REQUEST_CREATED", resourceType: "material_request", resourceId: "mr3", resourceLabel: "River Sand — 500 cu ft",
    metadata: { project: "Metro Station Phase 2" }, createdAt: minutesAgo(420),
  },
  {
    id: "a10", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "MATERIAL_REQUEST_REJECTED", resourceType: "material_request", resourceId: "mr4", resourceLabel: "Red Bricks — 2000 pcs",
    metadata: { reason: "Insufficient stock for other critical projects" }, createdAt: minutesAgo(480),
  },
  {
    id: "a11", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "PROJECT_CREATED", resourceType: "project", resourceId: "p5", resourceLabel: "Tech Park Block C",
    metadata: { budget: 9500000 }, createdAt: minutesAgo(720),
  },
  {
    id: "a12", organizationId: "org1", actorId: "u1", actorName: "Rajesh Kumar", actorAvatar: "RK", actorRole: "ORG_ADMIN",
    action: "CONTRACTOR_ASSIGNED", resourceType: "contractor", resourceId: "c1", resourceLabel: "Sharma Constructions → Skyline Tower",
    metadata: { agreedCost: 450000 }, createdAt: minutesAgo(1440),
  },
  {
    id: "a13", organizationId: "org1", actorId: "u3", actorName: "Amit Patel", actorAvatar: "AP", actorRole: "SITE_ENGINEER",
    action: "EXPENSE_CREATED", resourceType: "expense", resourceId: "e1", resourceLabel: "Cement + steel delivery",
    metadata: { amount: 720000, category: "material" }, createdAt: minutesAgo(1560),
  },
  {
    id: "a14", organizationId: "org1", actorId: "u2", actorName: "Priya Sharma", actorAvatar: "PS", actorRole: "PROJECT_MANAGER",
    action: "ALLOCATION_CREATED", resourceType: "inventory", resourceId: "i2", resourceLabel: "Steel Rebars 12mm — 40 tons reserved",
    metadata: { project: "Skyline Tower" }, createdAt: minutesAgo(1800),
  },
  {
    id: "a15", organizationId: "org1", actorId: "u1", actorName: "Rajesh Kumar", actorAvatar: "RK", actorRole: "ORG_ADMIN",
    action: "USER_LOGIN", resourceType: "user", resourceId: "u2", resourceLabel: "Priya Sharma",
    metadata: { ip: "103.21.xx.xx" }, createdAt: minutesAgo(2100),
  },
];

export interface Phase {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  sequence: number;
  status: "pending" | "in_progress" | "completed";
  createdAt: string;
  updatedAt?: string;   // ← NEW
}

export interface Milestone {
  id: string;
  organizationId: string;
  projectId: string;
  phaseId?: string;
  title: string;
  description?: string;
  dueDate: string;
  status: "pending" | "in_progress" | "submitted" | "approved" | "rejected";
  submittedBy?: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  reviewerComment?: string;
  createdAt: string;
  updatedAt?: string;  
}

export const phases: Phase[] = [
  { id: "ph1", organizationId: "org1", projectId: "p1", name: "Site Preparation", sequence: 1, status: "completed", createdAt: "2026-01-15" },
  { id: "ph2", organizationId: "org1", projectId: "p1", name: "Foundation Work",  sequence: 2, status: "in_progress", createdAt: "2026-02-01" },
  { id: "ph3", organizationId: "org1", projectId: "p1", name: "Structural Frame", sequence: 3, status: "pending", createdAt: "2026-02-01" },
  { id: "ph4", organizationId: "org1", projectId: "p1", name: "MEP Installation", sequence: 4, status: "pending", createdAt: "2026-02-01" },
  { id: "ph5", organizationId: "org1", projectId: "p1", name: "Finishing & Handover", sequence: 5, status: "pending", createdAt: "2026-02-01" },
];

export const milestones: Milestone[] = [
  { id: "m1", organizationId: "org1", projectId: "p1", phaseId: "ph1", title: "Site survey & layout", dueDate: "2026-01-25", status: "approved", submittedBy: "Amit Patel", submittedAt: "2026-01-23", approvedBy: "Priya Sharma", approvedAt: "2026-01-24", reviewerComment: "Verified with drone footage.", createdAt: "2026-01-15" },
  { id: "m2", organizationId: "org1", projectId: "p1", phaseId: "ph2", title: "Excavation complete", dueDate: "2026-02-10", status: "approved", submittedBy: "Amit Patel", submittedAt: "2026-02-08", approvedBy: "Priya Sharma", approvedAt: "2026-02-09", createdAt: "2026-02-01" },
  { id: "m3", organizationId: "org1", projectId: "p1", phaseId: "ph2", title: "Foundation slab poured", dueDate: "2026-03-15", status: "submitted", submittedBy: "Amit Patel", submittedAt: "2026-03-12", createdAt: "2026-02-01" },
  { id: "m4", organizationId: "org1", projectId: "p1", phaseId: "ph2", title: "Foundation curing complete", dueDate: "2026-04-05", status: "in_progress", createdAt: "2026-02-01" },
  { id: "m5", organizationId: "org1", projectId: "p1", phaseId: "ph3", title: "Ground floor columns", dueDate: "2026-05-20", status: "pending", createdAt: "2026-02-01" },
  { id: "m6", organizationId: "org1", projectId: "p1", phaseId: "ph3", title: "First floor slab", dueDate: "2026-06-30", status: "pending", createdAt: "2026-02-01" },
];