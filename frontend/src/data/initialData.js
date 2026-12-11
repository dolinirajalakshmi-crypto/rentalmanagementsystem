export const TODAY = new Date('2026-12-10T00:00:00');

export const RATE_CARD = [
  { id: '1bhk-rent', type: 'Monthly Rental', config: '1BHK', amount: 10000, unitLabel: '/ month', noticeDays: 60 },
  { id: '2bhk-rent', type: 'Monthly Rental', config: '2BHK', amount: 20000, unitLabel: '/ month', noticeDays: 60 },
  { id: '3bhk-rent', type: 'Monthly Rental', config: '3BHK', amount: 30000, unitLabel: '/ month', noticeDays: 60 },
  { id: '2bhk-lease', type: 'Lump-Sum Lease', config: '2BHK House', amount: 500000, unitLabel: 'one-time lease', noticeDays: 60 },
];

export const INITIAL_UNITS = [
  { id: 'U-101', property: 'Greenview Residency', name: 'Flat 101', config: '1BHK', agreementType: 'Monthly Rental', defaultAmount: 10000, status: 'Occupied' },
  { id: 'U-102', property: 'Greenview Residency', name: 'Flat 102', config: '2BHK', agreementType: 'Monthly Rental', defaultAmount: 20000, status: 'Occupied' },
  { id: 'U-201', property: 'Greenview Residency', name: 'Flat 201', config: '3BHK', agreementType: 'Monthly Rental', defaultAmount: 30000, status: 'Occupied' },
  { id: 'U-202', property: 'Oakwood Villa', name: 'House 202', config: '2BHK House', agreementType: 'Lump-Sum Lease', defaultAmount: 500000, status: 'Occupied' },
  { id: 'U-301', property: 'Greenview Residency', name: 'Flat 301', config: '1BHK', agreementType: 'Monthly Rental', defaultAmount: 10000, status: 'Vacant' },
];

export const INITIAL_TENANTS = [
  { id: 'T-1', name: 'Priya Nair', phone: '+91 98765 43210', email: 'priya.nair@example.com', unitId: 'U-101', moveIn: '2026-01-15', status: 'Active', noticeDate: null, plannedMoveOut: null },
  { id: 'T-2', name: 'Aarav Sharma', phone: '+91 98230 11223', email: 'aarav.sharma@example.com', unitId: 'U-102', moveIn: '2026-02-01', status: 'Active', noticeDate: null, plannedMoveOut: null },
  { id: 'T-3', name: 'Rohan Mehta', phone: '+91 97654 88990', email: 'rohan.mehta@example.com', unitId: 'U-201', moveIn: '2025-12-20', status: 'Notice Given', noticeDate: '2026-12-01', plannedMoveOut: '2027-01-31' },
  { id: 'T-4', name: 'Kavita Iyer', phone: '+91 99001 55443', email: 'kavita.iyer@example.com', unitId: 'U-202', moveIn: '2025-03-01', status: 'Active', noticeDate: null, plannedMoveOut: null },
];

export const INITIAL_AGREEMENTS = [
  { id: 'AGR-101', tenantId: 'T-1', unitId: 'U-101', type: 'Monthly Rental', config: '1BHK', startDate: '2026-01-15', endDate: '2027-01-14', monthlyRent: 10000, depositOrLease: 20000, noticeDays: 60, status: 'Expiring Soon' },
  { id: 'AGR-102', tenantId: 'T-2', unitId: 'U-102', type: 'Monthly Rental', config: '2BHK', startDate: '2026-02-01', endDate: '2027-01-31', monthlyRent: 20000, depositOrLease: 40000, noticeDays: 60, status: 'Expiring Soon' },
  { id: 'AGR-103', tenantId: 'T-3', unitId: 'U-201', type: 'Monthly Rental', config: '3BHK', startDate: '2025-12-20', endDate: '2026-12-19', monthlyRent: 30000, depositOrLease: 60000, noticeDays: 60, status: 'Notice Given' },
  { id: 'AGR-104', tenantId: 'T-4', unitId: 'U-202', type: 'Lump-Sum Lease', config: '2BHK House', startDate: '2025-03-01', endDate: '2028-02-28', monthlyRent: 0, depositOrLease: 500000, noticeDays: 60, status: 'Active' },
];

export const INITIAL_INVOICES = [
  { id: 'INV-2026-12-01', tenantId: 'T-1', unitId: 'U-101', month: 'December 2026', baseRent: 10000, utilities: 500, lateFee: 0, paid: 10500, dueDate: '2026-12-05', status: 'Paid', receiptNo: 'REC-2026-0041', paidDate: '2026-12-03', method: 'UPI', ref: 'UPI-63918274' },
  { id: 'INV-2026-12-02', tenantId: 'T-2', unitId: 'U-102', month: 'December 2026', baseRent: 20000, utilities: 800, lateFee: 0, paid: 0, dueDate: '2026-12-05', status: 'Overdue', receiptNo: null, paidDate: null, method: null, ref: null },
  { id: 'INV-2026-12-03', tenantId: 'T-3', unitId: 'U-201', month: 'December 2026', baseRent: 30000, utilities: 1200, lateFee: 0, paid: 15000, dueDate: '2026-12-10', status: 'Partially Paid', receiptNo: 'REC-2026-0042', paidDate: '2026-12-08', method: 'Bank Transfer', ref: 'NEFT-901234' },
];

export const INITIAL_DEPOSITS = [
  { id: 'DEP-1', tenantId: 'T-1', unitId: 'U-101', kind: 'Security Deposit', required: 20000, paid: 20000, deductions: 0, deductionNotes: '', status: 'Held' },
  { id: 'DEP-2', tenantId: 'T-2', unitId: 'U-102', kind: 'Security Deposit', required: 40000, paid: 40000, deductions: 0, deductionNotes: '', status: 'Held' },
  { id: 'DEP-3', tenantId: 'T-3', unitId: 'U-201', kind: 'Security Deposit', required: 60000, paid: 60000, deductions: 2500, deductionNotes: 'Wall touch-up & cleaning', status: 'Held' },
  { id: 'DEP-4', tenantId: 'T-4', unitId: 'U-202', kind: 'Lease Amount (2BHK)', required: 500000, paid: 500000, deductions: 0, deductionNotes: '', status: 'Held' },
];

export const INITIAL_NOTIFICATIONS = [
  { id: 'N-1', tenantId: 'T-2', channel: 'WhatsApp', type: 'Overdue Rent', message: 'Reminder: Dec 2026 rent of ₹20,800 for Flat 102 is overdue.', sentAt: '2026-12-08 10:00 AM', status: 'Delivered' },
  { id: 'N-2', tenantId: 'T-1', channel: 'Email', type: 'Agreement Expiry (35 days)', message: 'Your 1BHK rental agreement expires on 2027-01-14. Please confirm renewal or 60-day notice.', sentAt: '2026-12-09 09:30 AM', status: 'Delivered' },
];

export const INITIAL_MAINTENANCE = [
  { id: 'MNT-101', tenantId: 'T-2', unitId: 'U-102', category: 'Plumbing', priority: 'High', title: 'Kitchen sink pipe leaking', status: 'In Progress', assignee: 'Ramesh Plumber', cost: 1200, createdAt: '2026-12-07' },
  { id: 'MNT-102', tenantId: 'T-1', unitId: 'U-101', category: 'Electrical', priority: 'Medium', title: 'Bedroom ceiling fan regulator faulty', status: 'Open', assignee: 'Unassigned', cost: 0, createdAt: '2026-12-09' },
  { id: 'MNT-103', tenantId: 'T-4', unitId: 'U-202', category: 'Appliance', priority: 'Low', title: 'Water purifier filter service', status: 'Resolved', assignee: 'AquaCare Vendor', cost: 1800, createdAt: '2026-11-28' },
];
