import { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  FileText,
  Wallet,
  Bell,
  Wrench,
  LayoutDashboard,
} from 'lucide-react';
import {
  TODAY,
  RATE_CARD,
  INITIAL_UNITS,
  INITIAL_TENANTS,
  INITIAL_AGREEMENTS,
  INITIAL_INVOICES,
  INITIAL_DEPOSITS,
  INITIAL_NOTIFICATIONS,
  INITIAL_MAINTENANCE,
} from './data/initialData';
import { checkHealth, fetchItems, createItem, deleteItem } from './api';

const fmtINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const daysBetween = (d1, d2) => Math.ceil((new Date(d2) - new Date(d1)) / (1000 * 60 * 60 * 24));

function badgeClass(status) {
  const map = {
    Paid: 'badge-success',
    Active: 'badge-success',
    Held: 'badge-info',
    Occupied: 'badge-info',
    Resolved: 'badge-success',
    Closed: 'badge-neutral',
    Vacant: 'badge-neutral',
    'Expiring Soon': 'badge-warning',
    'Partially Paid': 'badge-warning',
    Pending: 'badge-warning',
    'In Progress': 'badge-warning',
    'Notice Given': 'badge-purple',
    Overdue: 'badge-danger',
    Expired: 'badge-danger',
    High: 'badge-danger',
    Emergency: 'badge-danger',
    Medium: 'badge-warning',
    Low: 'badge-neutral',
    Open: 'badge-info',
    Refunded: 'badge-success',
    'Partially Refunded': 'badge-warning',
  };
  return map[status] || 'badge-neutral';
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, landlordOnly: false },
  { id: 'properties', label: 'Units & Rate Card', icon: Building2, landlordOnly: true },
  { id: 'tenants', label: 'Tenants', icon: Users, landlordOnly: true },
  { id: 'agreements', label: 'Agreements & Expiry', icon: FileText, landlordOnly: false },
  { id: 'rent', label: 'Rent & Deposits', icon: Wallet, landlordOnly: false },
  { id: 'notifications', label: 'Pending Notifications', icon: Bell, landlordOnly: true },
  { id: 'maintenance', label: 'Maintenance Requests', icon: Wrench, landlordOnly: false },
];

export default function App() {
  const [role, setRole] = useState('landlord');
  const [currentView, setCurrentView] = useState('dashboard');
  const [rentTab, setRentTab] = useState('invoices');
  const [tenantFilter, setTenantFilter] = useState('All');
  const [tenantSearch, setTenantSearch] = useState('');
  const [maintenanceFilter, setMaintenanceFilter] = useState('All');
  const [receiptCounter, setReceiptCounter] = useState(43);

  const [units, setUnits] = useState(INITIAL_UNITS);
  const [tenants, setTenants] = useState(INITIAL_TENANTS);
  const [agreements, setAgreements] = useState(INITIAL_AGREEMENTS);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [deposits, setDeposits] = useState(INITIAL_DEPOSITS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [maintenance, setMaintenance] = useState(INITIAL_MAINTENANCE);

  const [modal, setModal] = useState(null); // { type, payload }
  const [backendStatus, setBackendStatus] = useState('checking'); // 'connected' | 'offline' | 'checking'
  const [backendItems, setBackendItems] = useState([]);

  useEffect(() => {
    let active = true;
    async function initBackend() {
      try {
        await checkHealth();
        const items = await fetchItems();
        if (active) {
          setBackendStatus('connected');
          setBackendItems(items);
        }
      } catch {
        if (active) setBackendStatus('offline');
      }
    }
    initBackend();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateBackendItem = async (payload) => {
    const created = await createItem(payload);
    setBackendItems((prev) => [created, ...prev]);
    return created;
  };

  const handleDeleteBackendItem = async (id) => {
    await deleteItem(id);
    setBackendItems((prev) => prev.filter((item) => item.id !== id));
  };
  const [toasts, setToasts] = useState([]);

  const getTenant = (id) => tenants.find((t) => t.id === id);
  const getUnit = (id) => units.find((u) => u.id === id);

  const showToast = (msg) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  };

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    if (newRole === 'tenant' && ['properties', 'tenants', 'notifications'].includes(currentView)) {
      setCurrentView('dashboard');
    }
  };

  const sendReminder = (invId) => {
    const inv = invoices.find((i) => i.id === invId);
    const t = getTenant(inv.tenantId);
    const u = getUnit(inv.unitId);
    const bal = inv.baseRent + inv.utilities + inv.lateFee - inv.paid;
    setNotifications((prev) => [
      {
        id: `N-${prev.length + 1}`,
        tenantId: t.id,
        channel: 'WhatsApp',
        type: 'Pending Rent Reminder',
        message: `Reminder: ${inv.month} balance of ${fmtINR(bal)} for ${u.name} is pending. Please pay at your earliest.`,
        sentAt: 'Just now',
        status: 'Delivered',
      },
      ...prev,
    ]);
    showToast(`Pending rent reminder sent to ${t.name} via WhatsApp.`);
  };

  const sendAllPendingReminders = () => {
    invoices.filter((i) => i.status !== 'Paid').forEach((i) => sendReminder(i.id));
  };

  const renewAgreement = (agrId) => {
    setAgreements((prev) =>
      prev.map((a) => {
        if (a.id !== agrId) return a;
        const d = new Date(a.endDate);
        d.setFullYear(d.getFullYear() + 1);
        const newEnd = d.toISOString().slice(0, 10);
        showToast(`Agreement ${a.id} renewed for 1 year (ends ${newEnd}).`);
        return { ...a, endDate: newEnd, status: 'Active' };
      })
    );
  };

  const updateMaintenanceStatus = (id, status) => {
    setMaintenance((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    showToast(`Ticket ${id} marked as ${status}.`);
  };

  // Header metadata
  const headerMap = {
    dashboard: {
      title: role === 'tenant' ? 'Welcome, Aarav Sharma' : 'Dashboard',
      subtitle:
        role === 'tenant'
          ? 'Greenview Residency • Flat 102 (2BHK)'
          : 'Portfolio overview, monthly rent collection, lease expiries & maintenance',
    },
    properties: {
      title: 'Units & Rate Card',
      subtitle: 'Standard rental & lease pricing with 60-day prior notice condition',
    },
    tenants: {
      title: 'Manage Tenants',
      subtitle: 'Tenant directory, unit assignments & 60-day house-change notices',
    },
    agreements: {
      title: 'Rental Agreements & Expiry Tracking',
      subtitle: 'Track 1BHK/2BHK/3BHK rentals, ₹5,00,000 2BHK leases, 60-day notices & renewals',
    },
    rent: {
      title: 'Rent & Deposit Tracking',
      subtitle: 'Monthly rent ledger, security deposits, ₹5,00,000 lease tracking & receipts',
    },
    notifications: {
      title: 'Pending Rent & Expiry Notifications',
      subtitle: 'Automated reminders for overdue rent and upcoming 60-day lease expiries',
    },
    maintenance: {
      title: 'Maintenance Requests',
      subtitle: 'Submit, assign, and track property repair tickets',
    },
  };

  const { title, subtitle } = headerMap[currentView];

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">RF</div>
          <div>
            <div className="brand-name">RentFlow</div>
            <div className="brand-sub">React + Vite OS</div>
          </div>
        </div>

        <div className="role-switcher">
          <label htmlFor="roleSelect">Viewing As</label>
          <select id="roleSelect" value={role} onChange={(e) => handleRoleChange(e.target.value)}>
            <option value="landlord">Landlord / Admin</option>
            <option value="tenant">Tenant Portal (Aarav Sharma - 2BHK)</option>
          </select>
        </div>

        <nav className="nav-menu">
          {NAV_ITEMS.filter((item) => role === 'landlord' || !item.landlordOnly).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${currentView === item.id ? 'active' : ''}`}
                onClick={() => setCurrentView(item.id)}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="policy-pill">
            <strong>Policy Active</strong>
            <span>60-day prior notice required before changing house</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-area">
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <p className="subtitle">{subtitle}</p>
          </div>
          <div className="topbar-actions">
            <span
              className={`badge ${
                backendStatus === 'connected'
                  ? 'badge-success'
                  : backendStatus === 'offline'
                  ? 'badge-danger'
                  : 'badge-warning'
              }`}
              title="Backend API status (http://localhost:5000/api)"
            >
              {backendStatus === 'connected'
                ? 'API Connected'
                : backendStatus === 'offline'
                ? 'API Offline'
                : 'Checking API...'}
            </span>
            {currentView === 'dashboard' && role === 'landlord' && (
              <>
                <button className="btn" onClick={() => setModal({ type: 'notice', payload: '' })}>
                  Record 60-Day Notice
                </button>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'agreement' })}>
                  + New Agreement
                </button>
              </>
            )}
            {currentView === 'dashboard' && role === 'tenant' && (
              <>
                <button className="btn" onClick={() => setModal({ type: 'notice', payload: 'T-2' })}>
                  Give 60-Day House Change Notice
                </button>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'maintenance', payload: 'T-2' })}>
                  + Report Maintenance
                </button>
              </>
            )}
            {currentView === 'properties' && (
              <button className="btn btn-primary" onClick={() => setModal({ type: 'unit' })}>
                + Add Unit
              </button>
            )}
            {currentView === 'tenants' && (
              <>
                <button className="btn" onClick={() => setModal({ type: 'notice', payload: '' })}>
                  Record 60-Day Notice
                </button>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'tenant' })}>
                  + Add Tenant
                </button>
              </>
            )}
            {currentView === 'agreements' && role === 'landlord' && (
              <button className="btn btn-primary" onClick={() => setModal({ type: 'agreement' })}>
                + New Agreement
              </button>
            )}
            {currentView === 'rent' && role === 'landlord' && (
              <button
                className="btn btn-primary"
                onClick={() =>
                  showToast(
                    'January 2027 monthly rent ledger queued for all active Monthly Rental units (1BHK ₹10k, 2BHK ₹20k, 3BHK ₹30k).'
                  )
                }
              >
                Generate Next Month Ledger
              </button>
            )}
            {currentView === 'notifications' && (
              <button className="btn btn-primary" onClick={sendAllPendingReminders}>
                Send All Pending Rent Reminders ({invoices.filter((i) => i.status !== 'Paid').length})
              </button>
            )}
            {currentView === 'maintenance' && (
              <button className="btn btn-primary" onClick={() => setModal({ type: 'maintenance', payload: '' })}>
                + New Maintenance Request
              </button>
            )}
          </div>
        </header>

        <div className="view-container">
          {currentView === 'dashboard' && role === 'landlord' && (
            <LandlordDashboard
              units={units}
              invoices={invoices}
              agreements={agreements}
              maintenance={maintenance}
              getTenant={getTenant}
              getUnit={getUnit}
              onNavigate={(view, tab) => {
                if (tab) setRentTab(tab);
                setCurrentView(view);
              }}
              onRecordPay={(invId) => setModal({ type: 'payment', payload: invId })}
              onReceipt={(invId) => setModal({ type: 'receipt', payload: invId })}
              onNotify={sendReminder}
            />
          )}

          {currentView === 'dashboard' && role === 'tenant' && (
            <TenantDashboard
              tenant={getTenant('T-2')}
              unit={getUnit('U-102')}
              agr={agreements.find((a) => a.tenantId === 'T-2')}
              inv={invoices.find((i) => i.tenantId === 'T-2')}
              maintenanceCount={maintenance.filter((m) => m.tenantId === 'T-2').length}
              onPay={(invId) => setModal({ type: 'payment', payload: invId })}
            />
          )}

          {currentView === 'properties' && (
            <>
              <div className="rate-grid">
                {RATE_CARD.map((r) => (
                  <div key={r.id} className="rate-card">
                    <span className={`badge ${r.type === 'Lump-Sum Lease' ? 'badge-purple' : 'badge-info'}`}>
                      {r.type}
                    </span>
                    <div style={{ fontWeight: 700, fontSize: 16, marginTop: 8 }}>{r.config}</div>
                    <div className="rate-price">{fmtINR(r.amount)}</div>
                    <div className="subtitle">{r.unitLabel}</div>
                    <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                      Condition: <strong>{r.noticeDays} days</strong> prior notice before changing house
                    </div>
                  </div>
                ))}
              </div>
              <div className="card">
                <div className="card-header">
                  <h3>Property Units</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Property</th>
                        <th>Config</th>
                        <th>Agreement Mode</th>
                        <th>Standard Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {units.map((u) => (
                        <tr key={u.id}>
                          <td><strong>{u.name}</strong></td>
                          <td>{u.property}</td>
                          <td>{u.config}</td>
                          <td>{u.agreementType}</td>
                          <td>
                            <strong>{fmtINR(u.defaultAmount)}</strong>{' '}
                            {u.agreementType === 'Monthly Rental' ? '/ mo' : '(Lease)'}
                          </td>
                          <td><span className={`badge ${badgeClass(u.status)}`}>{u.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {currentView === 'tenants' && (
            <>
              <div className="toolbar">
                <div className="tab-group">
                  {['All', 'Active', 'Notice Given'].map((tab) => (
                    <button
                      key={tab}
                      className={`tab-btn ${tenantFilter === tab ? 'active' : ''}`}
                      onClick={() => setTenantFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <input
                  className="search-input"
                  placeholder="Search tenant, phone, unit..."
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                />
              </div>
              <div className="card">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Tenant</th>
                        <th>Contact</th>
                        <th>Unit</th>
                        <th>Move-In</th>
                        <th>Status / Notice</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tenants
                        .filter((t) => {
                          const matchTab = tenantFilter === 'All' || t.status === tenantFilter;
                          const q = tenantSearch.toLowerCase();
                          const u = getUnit(t.unitId);
                          return (
                            matchTab &&
                            (t.name.toLowerCase().includes(q) ||
                              t.phone.includes(q) ||
                              u.name.toLowerCase().includes(q))
                          );
                        })
                        .map((t) => {
                          const u = getUnit(t.unitId);
                          return (
                            <tr key={t.id}>
                              <td>
                                <strong>{t.name}</strong>
                                <br />
                                <span className="subtitle">{t.id}</span>
                              </td>
                              <td>
                                {t.phone}
                                <br />
                                <span className="subtitle">{t.email}</span>
                              </td>
                              <td>
                                {u.name} ({u.config})
                                <br />
                                <span className="subtitle">{u.agreementType}</span>
                              </td>
                              <td>{t.moveIn}</td>
                              <td>
                                <span className={`badge ${badgeClass(t.status)}`}>{t.status}</span>
                                {t.plannedMoveOut && <div className="subtitle">Move-out: {t.plannedMoveOut}</div>}
                              </td>
                              <td>
                                <div className="row" style={{ gap: '6px' }}>
                                  <button className="btn btn-sm" onClick={() => setModal({ type: 'editTenant', payload: t })}>
                                    Edit
                                  </button>
                                  <button className="btn btn-sm" onClick={() => setModal({ type: 'notice', payload: t.id })}>
                                    60-Day Notice
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {currentView === 'agreements' && (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Agreement</th>
                      <th>Tenant & Unit</th>
                      <th>Type</th>
                      <th>Rent / Lease Amt</th>
                      <th>Term & Expiry</th>
                      <th>Notice Rule</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(role === 'tenant' ? agreements.filter((a) => a.tenantId === 'T-2') : agreements).map((a) => {
                      const t = getTenant(a.tenantId);
                      const u = getUnit(a.unitId);
                      const daysLeft = daysBetween(TODAY, a.endDate);
                      return (
                        <tr key={a.id}>
                          <td><strong>{a.id}</strong></td>
                          <td>
                            {t.name}
                            <br />
                            <span className="subtitle">{u.name} ({a.config})</span>
                          </td>
                          <td>{a.type}</td>
                          <td>
                            {a.type === 'Monthly Rental' ? (
                              <>
                                <strong>{fmtINR(a.monthlyRent)}/mo</strong>
                                <br />
                                <span className="subtitle">Dep: {fmtINR(a.depositOrLease)}</span>
                              </>
                            ) : (
                              <>
                                <strong>{fmtINR(a.depositOrLease)}</strong>
                                <br />
                                <span className="subtitle">One-time lease</span>
                              </>
                            )}
                          </td>
                          <td>
                            {a.startDate} → {a.endDate}
                            <br />
                            <span className="subtitle" style={{ color: daysLeft <= 60 ? 'var(--warning)' : 'inherit' }}>
                              {daysLeft} days remaining
                            </span>
                          </td>
                          <td>{a.noticeDays} days prior</td>
                          <td><span className={`badge ${badgeClass(a.status)}`}>{a.status}</span></td>
                          <td>
                            {role === 'landlord' ? (
                              <button className="btn btn-sm" onClick={() => renewAgreement(a.id)}>
                                Renew +1 Yr
                              </button>
                            ) : (
                              <button className="btn btn-sm" onClick={() => setModal({ type: 'notice', payload: t.id })}>
                                Give Notice
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentView === 'rent' && (
            <>
              <div className="tab-group">
                <button className={`tab-btn ${rentTab === 'invoices' ? 'active' : ''}`} onClick={() => setRentTab('invoices')}>
                  Monthly Rent Ledger
                </button>
                <button className={`tab-btn ${rentTab === 'deposits' ? 'active' : ''}`} onClick={() => setRentTab('deposits')}>
                  Security Deposits & Lease Amounts
                </button>
              </div>
              {rentTab === 'invoices' ? (
                <div className="card">
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Invoice</th>
                          <th>Tenant & Unit</th>
                          <th>Month</th>
                          <th>Total Due</th>
                          <th>Paid</th>
                          <th>Balance</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(role === 'tenant' ? invoices.filter((i) => i.tenantId === 'T-2') : invoices).map((inv) => {
                          const t = getTenant(inv.tenantId);
                          const u = getUnit(inv.unitId);
                          const total = inv.baseRent + inv.utilities + inv.lateFee;
                          const bal = total - inv.paid;
                          return (
                            <tr key={inv.id}>
                              <td><strong>{inv.id}</strong></td>
                              <td>
                                {t.name}
                                <br />
                                <span className="subtitle">{u.name} ({u.config})</span>
                              </td>
                              <td>{inv.month}</td>
                              <td>
                                {fmtINR(total)}
                                <br />
                                <span className="subtitle">Rent {fmtINR(inv.baseRent)} + Util {fmtINR(inv.utilities)}</span>
                              </td>
                              <td>{fmtINR(inv.paid)}</td>
                              <td><strong>{fmtINR(bal)}</strong></td>
                              <td><span className={`badge ${badgeClass(inv.status)}`}>{inv.status}</span></td>
                              <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {bal > 0 && (
                                  <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => setModal({ type: 'payment', payload: inv.id })}
                                  >
                                    {role === 'tenant' ? 'Pay Now' : 'Record Payment'}
                                  </button>
                                )}
                                {inv.receiptNo && (
                                  <button className="btn btn-sm" onClick={() => setModal({ type: 'receipt', payload: inv.id })}>
                                    Receipt
                                  </button>
                                )}
                                {role === 'landlord' && bal > 0 && (
                                  <button className="btn btn-sm" onClick={() => sendReminder(inv.id)}>
                                    Send Reminder
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="card">
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Tenant & Unit</th>
                          <th>Type</th>
                          <th>Held Amount</th>
                          <th>Deductions</th>
                          <th>Net Refundable</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(role === 'tenant' ? deposits.filter((d) => d.tenantId === 'T-2') : deposits).map((d) => {
                          const t = getTenant(d.tenantId);
                          const u = getUnit(d.unitId);
                          return (
                            <tr key={d.id}>
                              <td>
                                <strong>{t.name}</strong>
                                <br />
                                <span className="subtitle">{u.name} ({u.config})</span>
                              </td>
                              <td>{d.kind}</td>
                              <td><strong>{fmtINR(d.paid)}</strong></td>
                              <td>
                                {fmtINR(d.deductions)}
                                {d.deductionNotes && (
                                  <>
                                    <br />
                                    <span className="subtitle">{d.deductionNotes}</span>
                                  </>
                                )}
                              </td>
                              <td><strong>{fmtINR(d.paid - d.deductions)}</strong></td>
                              <td><span className={`badge ${badgeClass(d.status)}`}>{d.status}</span></td>
                              <td>
                                {role === 'landlord' ? (
                                  <button className="btn btn-sm" onClick={() => setModal({ type: 'deposit', payload: d.id })}>
                                    Settle / Deduct
                                  </button>
                                ) : (
                                  '—'
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {currentView === 'notifications' && (
            <div className="card">
              <div className="card-header">
                <h3>Notification Delivery Log</h3>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Tenant</th>
                      <th>Channel</th>
                      <th>Trigger Type</th>
                      <th>Message</th>
                      <th>Sent At</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notifications.map((n) => (
                      <tr key={n.id}>
                        <td><strong>{getTenant(n.tenantId).name}</strong></td>
                        <td><span className="badge badge-info">{n.channel}</span></td>
                        <td>{n.type}</td>
                        <td>{n.message}</td>
                        <td>{n.sentAt}</td>
                        <td><span className="badge badge-success">{n.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentView === 'maintenance' && (
            <>
              <div className="toolbar">
                <div className="tab-group">
                  {['All', 'Open', 'In Progress', 'Resolved'].map((tab) => (
                    <button
                      key={tab}
                      className={`tab-btn ${maintenanceFilter === tab ? 'active' : ''}`}
                      onClick={() => setMaintenanceFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <div className="card">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Ticket</th>
                        <th>Unit & Tenant</th>
                        <th>Issue</th>
                        <th>Priority</th>
                        <th>Assignee & Cost</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {maintenance
                        .filter((m) => (role === 'tenant' ? m.tenantId === 'T-2' : true))
                        .filter((m) => maintenanceFilter === 'All' || m.status === maintenanceFilter)
                        .map((m) => (
                          <tr key={m.id}>
                            <td>
                              <strong>{m.id}</strong>
                              <br />
                              <span className="subtitle">{m.createdAt}</span>
                            </td>
                            <td>
                              {getUnit(m.unitId).name}
                              <br />
                              <span className="subtitle">{getTenant(m.tenantId).name}</span>
                            </td>
                            <td>
                              <strong>{m.title}</strong>
                              <br />
                              <span className="subtitle">{m.category}</span>
                            </td>
                            <td><span className={`badge ${badgeClass(m.priority)}`}>{m.priority}</span></td>
                            <td>
                              {m.assignee}
                              <br />
                              <span className="subtitle">{m.cost ? fmtINR(m.cost) : 'No cost logged'}</span>
                            </td>
                            <td>
                              {role === 'tenant' ? (
                                <span className={`badge ${badgeClass(m.status)}`}>{m.status}</span>
                              ) : (
                                <select
                                  value={m.status}
                                  onChange={(e) => updateMaintenanceStatus(m.id, e.target.value)}
                                  style={{
                                    padding: '5px 8px',
                                    borderRadius: 6,
                                    border: '1px solid var(--border)',
                                    fontSize: 12.5,
                                  }}
                                >
                                  {['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                                    <option key={s}>{s}</option>
                                  ))}
                                </select>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Modals */}
      {modal && (
        <ModalManager
          modal={modal}
          onClose={() => setModal(null)}
          role={role}
          units={units}
          tenants={tenants}
          invoices={invoices}
          deposits={deposits}
          getTenant={getTenant}
          getUnit={getUnit}
          onRecordPayment={(invId, amt, method, ref) => {
            const receiptNo = `REC-2026-00${receiptCounter}`;
            setReceiptCounter((c) => c + 1);
            setInvoices((prev) =>
              prev.map((inv) => {
                if (inv.id !== invId) return inv;
                const newPaid = inv.paid + amt;
                const total = inv.baseRent + inv.utilities + inv.lateFee;
                return {
                  ...inv,
                  paid: newPaid,
                  status: newPaid >= total ? 'Paid' : 'Partially Paid',
                  receiptNo,
                  paidDate: '2026-12-10',
                  method,
                  ref,
                };
              })
            );
            showToast(`Payment recorded! Receipt ${receiptNo} generated.`);
            setModal({ type: 'receipt', payload: invId });
          }}
          onSubmitNotice={(tid, noticeDate, moveOutDate) => {
            const t = getTenant(tid);
            setTenants((prev) =>
              prev.map((x) => (x.id === tid ? { ...x, status: 'Notice Given', noticeDate, plannedMoveOut: moveOutDate } : x))
            );
            setAgreements((prev) => prev.map((a) => (a.tenantId === tid ? { ...a, status: 'Notice Given' } : a)));
            setModal(null);
            showToast(`60-day house-change notice recorded for ${t.name}.`);
          }}
          onAddAgreement={(newAgr) => {
            setAgreements((prev) => [newAgr, ...prev]);
            setUnits((prev) => prev.map((u) => (u.id === newAgr.unitId ? { ...u, status: 'Occupied' } : u)));
            setModal(null);
            showToast('New agreement created with 60-day notice policy.');
          }}
          onSettleDeposit={(depId, deductions, deductionNotes, status) => {
            const d = deposits.find((x) => x.id === depId);
            setDeposits((prev) =>
              prev.map((x) => (x.id === depId ? { ...x, deductions, deductionNotes, status } : x))
            );
            setModal(null);
            showToast(`Updated ${d.kind} settlement. Net refundable: ${fmtINR(d.paid - deductions)}.`);
          }}
          onAddMaintenance={(ticket) => {
            setMaintenance((prev) => [ticket, ...prev]);
            setModal(null);
            showToast('Maintenance request submitted.');
          }}
          onAddTenant={(t) => {
            setTenants((prev) => [t, ...prev]);
            setUnits((prev) => prev.map((u) => (u.id === t.unitId ? { ...u, status: 'Occupied' } : u)));
            setModal(null);
            showToast('Tenant added successfully.');
          }}
          onEditTenant={(updated) => {
            setTenants((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
            setModal(null);
            showToast('Tenant details updated.');
          }}
          onAddUnit={(u) => {
            setUnits((prev) => [...prev, u]);
            setModal(null);
            showToast('Unit added to portfolio.');
          }}
        />
      )}

      {/* Toasts */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}

function LandlordDashboard({ units, invoices, agreements, maintenance, getTenant, getUnit, onNavigate, onRecordPay, onReceipt, onNotify }) {
  const totalExpected = invoices.reduce((s, i) => s + i.baseRent + i.utilities + i.lateFee, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.paid, 0);
  const totalPending = totalExpected - totalCollected;
  const expiringSoon = agreements.filter((a) => daysBetween(TODAY, a.endDate) <= 60).length;
  const openTickets = maintenance.filter((m) => m.status !== 'Resolved' && m.status !== 'Closed').length;
  const occupiedCount = units.filter((u) => u.status === 'Occupied').length;

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card clickable" onClick={() => onNavigate('properties')}>
          <div className="kpi-label">Occupancy</div>
          <div className="kpi-value">{occupiedCount} / {units.length} Units</div>
          <div className="kpi-meta">{Math.round((occupiedCount / units.length) * 100)}% occupied</div>
        </div>
        <div className="kpi-card clickable" onClick={() => onNavigate('rent', 'invoices')}>
          <div className="kpi-label">Dec 2026 Rent Collected</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>{fmtINR(totalCollected)}</div>
          <div className="kpi-meta">of {fmtINR(totalExpected)} expected</div>
        </div>
        <div className="kpi-card clickable" onClick={() => onNavigate('rent', 'invoices')}>
          <div className="kpi-label">Pending / Overdue Rent</div>
          <div className="kpi-value" style={{ color: 'var(--danger)' }}>{fmtINR(totalPending)}</div>
          <div className="kpi-meta">{invoices.filter((i) => i.status !== 'Paid').length} tenants pending</div>
        </div>
        <div className="kpi-card clickable" onClick={() => onNavigate('agreements')}>
          <div className="kpi-label">Expiring Agreements (≤60d)</div>
          <div className="kpi-value" style={{ color: 'var(--warning)' }}>{expiringSoon}</div>
          <div className="kpi-meta">Includes 60-day notice alerts</div>
        </div>
        <div className="kpi-card clickable" onClick={() => onNavigate('maintenance')}>
          <div className="kpi-label">Open Maintenance</div>
          <div className="kpi-value">{openTickets}</div>
          <div className="kpi-meta">Active repair requests</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Agreement Expiry & 60-Day Notice Tracker</h3>
            <button className="btn btn-sm" onClick={() => onNavigate('agreements')}>View All</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Tenant & Unit</th><th>Type</th><th>Ends On</th><th>Status</th></tr>
              </thead>
              <tbody>
                {agreements.map((a) => {
                  const t = getTenant(a.tenantId);
                  const u = getUnit(a.unitId);
                  const d = daysBetween(TODAY, a.endDate);
                  return (
                    <tr key={a.id}>
                      <td><strong>{t.name}</strong><br /><span className="subtitle">{u.name} ({a.config})</span></td>
                      <td>{a.type}</td>
                      <td>{a.endDate}<br /><span className="subtitle">{d} days left</span></td>
                      <td><span className={`badge ${badgeClass(a.status)}`}>{a.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Pending Rent & Quick Actions</h3>
            <button className="btn btn-sm" onClick={() => onNavigate('rent', 'invoices')}>Open Ledger</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Tenant</th><th>Balance</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const t = getTenant(inv.tenantId);
                  const bal = inv.baseRent + inv.utilities + inv.lateFee - inv.paid;
                  return (
                    <tr key={inv.id}>
                      <td><strong>{t.name}</strong><br /><span className="subtitle">Due {inv.dueDate}</span></td>
                      <td>{fmtINR(bal)}</td>
                      <td><span className={`badge ${badgeClass(inv.status)}`}>{inv.status}</span></td>
                      <td>
                        {bal > 0 ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-primary btn-sm" onClick={() => onRecordPay(inv.id)}>Record Pay</button>
                            <button className="btn btn-sm" onClick={() => onNotify(inv.id)}>Notify</button>
                          </div>
                        ) : (
                          <button className="btn btn-sm" onClick={() => onReceipt(inv.id)}>Receipt</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

function TenantDashboard({ tenant, unit, agr, inv, maintenanceCount, onPay }) {
  const balance = inv ? inv.baseRent + inv.utilities + inv.lateFee - inv.paid : 0;
  const daysLeft = daysBetween(TODAY, agr.endDate);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Monthly Rent ({unit.config})</div>
          <div className="kpi-value">{fmtINR(agr.monthlyRent)}</div>
          <div className="kpi-meta">Security Deposit Held: {fmtINR(agr.depositOrLease)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Current Balance Due</div>
          <div className="kpi-value" style={{ color: balance > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {fmtINR(balance)}
          </div>
          <div className="kpi-meta">{inv ? `Due: ${inv.dueDate} (${inv.status})` : 'All clear'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Agreement Expiry</div>
          <div className="kpi-value">{daysLeft} days</div>
          <div className="kpi-meta">Ends {agr.endDate} • 60-day notice rule</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">My Maintenance Tickets</div>
          <div className="kpi-value">{maintenanceCount}</div>
          <div className="kpi-meta">Track repair progress</div>
        </div>
      </div>

      {balance > 0 && (
        <div className="card">
          <div className="card-header">
            <h3>Pending Rent Invoice — {inv.month}</h3>
            <button className="btn btn-primary btn-sm" onClick={() => onPay(inv.id)}>
              Pay Now ({fmtINR(balance)})
            </button>
          </div>
          <div className="card-body">
            Base Rent: <strong>{fmtINR(inv.baseRent)}</strong> + Utilities: <strong>{fmtINR(inv.utilities)}</strong>.
            Pay online or contact landlord to log offline payment and get your instant PDF receipt.
          </div>
        </div>
      )}
    </>
  );
}

function ModalManager({
  modal,
  onClose,
  role,
  units,
  tenants,
  invoices,
  deposits,
  getTenant,
  getUnit,
  onRecordPayment,
  onSubmitNotice,
  onAddAgreement,
  onSettleDeposit,
  onAddMaintenance,
  onAddTenant,
  onEditTenant,
  onAddUnit,
}) {
  const { type, payload } = modal;

  const titles = {
    payment: 'Record Rent Payment',
    receipt: 'Payment Receipt',
    notice: '60-Day House-Change / Move-Out Notice',
    agreement: 'Create Rental / Lease Agreement',
    deposit: 'Settle Security Deposit / Lease Amount',
    maintenance: 'New Maintenance Request',
    tenant: 'Add New Tenant',
    unit: 'Add Property Unit',
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2>{titles[type]}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        <div className="modal-body">
          {type === 'payment' && <PaymentForm inv={invoices.find((i) => i.id === payload)} getTenant={getTenant} onClose={onClose} onSubmit={onRecordPayment} />}
          {type === 'receipt' && <ReceiptView inv={invoices.find((i) => i.id === payload)} getTenant={getTenant} getUnit={getUnit} onClose={onClose} />}
          {type === 'notice' && <NoticeForm tenants={tenants} getUnit={getUnit} preselected={payload} onClose={onClose} onSubmit={onSubmitNotice} />}
          {type === 'agreement' && <AgreementForm units={units} tenants={tenants} onClose={onClose} onSubmit={onAddAgreement} />}
          {type === 'deposit' && <DepositForm dep={deposits.find((d) => d.id === payload)} getTenant={getTenant} onClose={onClose} onSubmit={onSettleDeposit} />}
          {type === 'maintenance' && <MaintenanceForm role={role} tenants={tenants} getUnit={getUnit} preselected={payload} onClose={onClose} onSubmit={onAddMaintenance} />}
          {type === 'tenant' && <TenantForm units={units} onClose={onClose} onSubmit={onAddTenant} />}
          {type === 'editTenant' && <EditTenantForm tenant={payload} onClose={onClose} onSubmit={onEditTenant} />}
          {type === 'unit' && <UnitForm unitsCount={units.length} onClose={onClose} onSubmit={onAddUnit} />}
        </div>
      </div>
    </div>
  );
}

function PaymentForm({ inv, getTenant, onClose, onSubmit }) {
  const total = inv.baseRent + inv.utilities + inv.lateFee;
  const bal = total - inv.paid;
  const [amount, setAmount] = useState(bal);
  const [method, setMethod] = useState('UPI');
  const [ref, setRef] = useState(`UPI-${Math.floor(10000000 + Math.random() * 90000000)}`);

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(inv.id, Number(amount), method, ref);
      }}
    >
      <div className="alert-box alert-info">
        Tenant: <strong>{getTenant(inv.tenantId).name}</strong> • Invoice: <strong>{inv.id}</strong> • Remaining Balance:{' '}
        <strong>{fmtINR(bal)}</strong>
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label>Amount Paying (₹)</label>
          <input type="number" value={amount} min={1} max={bal} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Payment Method</label>
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>UPI</option>
            <option>Bank Transfer</option>
            <option>Cash</option>
            <option>Card</option>
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Transaction Reference ID</label>
        <input type="text" value={ref} onChange={(e) => setRef(e.target.value)} required />
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Confirm & Generate Receipt</button>
      </div>
    </form>
  );
}

function ReceiptView({ inv, getTenant, getUnit, onClose }) {
  const t = getTenant(inv.tenantId);
  const u = getUnit(inv.unitId);
  const total = inv.baseRent + inv.utilities + inv.lateFee;
  const bal = total - inv.paid;

  return (
    <>
      <div className="receipt-box">
        <div className="receipt-header">
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>RentFlow Property Receipt</div>
            <div className="subtitle">{u.property} • {u.name} ({u.config})</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{inv.receiptNo}</div>
            <div className="subtitle">Date: {inv.paidDate}</div>
          </div>
        </div>
        <div className="receipt-line"><span>Tenant</span><strong>{t.name}</strong></div>
        <div className="receipt-line"><span>Billing Period</span><span>{inv.month}</span></div>
        <div className="receipt-line"><span>Base Rent</span><span>{fmtINR(inv.baseRent)}</span></div>
        <div className="receipt-line"><span>Utilities & Add-ons</span><span>{fmtINR(inv.utilities)}</span></div>
        <div className="receipt-line"><span>Payment Method</span><span>{inv.method} ({inv.ref})</span></div>
        <div className="receipt-line receipt-total"><span>Amount Paid</span><span>{fmtINR(inv.paid)}</span></div>
        <div className="receipt-line"><span>Remaining Balance</span><span>{fmtINR(bal)}</span></div>
      </div>
      <div className="form-actions" style={{ marginTop: 16 }}>
        <button className="btn" onClick={() => window.print()}>Print / Save PDF</button>
        <button className="btn btn-primary" onClick={onClose}>Done</button>
      </div>
    </>
  );
}

function NoticeForm({ tenants, getUnit, preselected, onClose, onSubmit }) {
  const [tid, setTid] = useState(preselected || tenants[0]?.id || '');
  const [noticeDate, setNoticeDate] = useState('2026-12-10');
  const [moveOutDate, setMoveOutDate] = useState('2027-02-08');
  const diff = daysBetween(noticeDate, moveOutDate);

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(tid, noticeDate, moveOutDate);
      }}
    >
      <div className="alert-box alert-warning">
        <strong>Mandatory Policy:</strong> Before changing or vacating the house, the tenant must notify at least{' '}
        <strong>60 days in advance</strong>.
      </div>
      <div className="form-group">
        <label>Tenant</label>
        <select value={tid} onChange={(e) => setTid(e.target.value)}>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({getUnit(t.unitId).name})</option>
          ))}
        </select>
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label>Notice Given Date</label>
          <input type="date" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Planned Move-Out Date</label>
          <input type="date" value={moveOutDate} onChange={(e) => setMoveOutDate(e.target.value)} required />
        </div>
      </div>
      {diff < 60 ? (
        <div className="alert-box alert-danger">
          Only <strong>{diff} days</strong> notice. Shortfall of {60 - diff} days against the 60-day policy (may incur deposit deduction).
        </div>
      ) : (
        <div className="alert-box alert-info">
          Valid <strong>{diff}-day</strong> notice (meets the 60-day requirement).
        </div>
      )}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Submit Notice</button>
      </div>
    </form>
  );
}

function AgreementForm({ units, tenants, onClose, onSubmit }) {
  const [uid, setUid] = useState(units[0]?.id || '');
  const selectedUnit = units.find((u) => u.id === uid) || units[0];
  const [tid, setTid] = useState(tenants[0]?.id || '');
  const [amt, setAmt] = useState(selectedUnit?.defaultAmount || 10000);
  const [noticeDays, setNoticeDays] = useState(60);
  const [startDate, setStartDate] = useState('2026-12-15');
  const [endDate, setEndDate] = useState('2027-12-14');

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        const u = units.find((x) => x.id === uid);
        const numAmt = Number(amt);
        onSubmit({
          id: `AGR-${Math.floor(200 + Math.random() * 800)}`,
          tenantId: tid,
          unitId: uid,
          type: u.agreementType,
          config: u.config,
          startDate,
          endDate,
          monthlyRent: u.agreementType === 'Monthly Rental' ? numAmt : 0,
          depositOrLease: u.agreementType === 'Monthly Rental' ? numAmt * 2 : numAmt,
          noticeDays: Number(noticeDays),
          status: 'Active',
        });
      }}
    >
      <div className="form-group">
        <label>Select Unit</label>
        <select
          value={uid}
          onChange={(e) => {
            const newId = e.target.value;
            setUid(newId);
            const u = units.find((x) => x.id === newId);
            if (u) setAmt(u.defaultAmount);
          }}
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>{u.name} — {u.config} ({u.agreementType})</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Tenant</label>
        <select value={tid} onChange={(e) => setTid(e.target.value)}>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label>Monthly Rent / Lease Amount (₹)</label>
          <input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Prior Notice Period (Days)</label>
          <input type="number" value={noticeDays} min={60} onChange={(e) => setNoticeDays(e.target.value)} required />
        </div>
      </div>
      <div className="form-row-2">
        <div className="form-group"><label>Start Date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></div>
        <div className="form-group"><label>End Date</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required /></div>
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Create Agreement</button>
      </div>
    </form>
  );
}

function DepositForm({ dep, getTenant, onClose, onSubmit }) {
  const [deductions, setDeductions] = useState(dep.deductions);
  const [notes, setNotes] = useState(dep.deductionNotes);
  const [status, setStatus] = useState(dep.status);

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(dep.id, Number(deductions), notes, status);
      }}
    >
      <div className="alert-box alert-info">
        Tenant: <strong>{getTenant(dep.tenantId).name}</strong> • Held ({dep.kind}): <strong>{fmtINR(dep.paid)}</strong>
      </div>
      <div className="form-group">
        <label>Deductions (₹) — Unpaid rent / repairs / short notice</label>
        <input type="number" value={deductions} min={0} max={dep.paid} onChange={(e) => setDeductions(e.target.value)} required />
      </div>
      <div className="form-group">
        <label>Deduction Notes</label>
        <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g., Painting, cleaning, or short-notice adjustment" />
      </div>
      <div className="form-group">
        <label>Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>Held</option>
          <option>Partially Refunded</option>
          <option>Refunded</option>
        </select>
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Save Settlement</button>
      </div>
    </form>
  );
}

function MaintenanceForm({ role, tenants, getUnit, preselected, onClose, onSubmit }) {
  const [tid, setTid] = useState(role === 'tenant' ? 'T-2' : preselected || tenants[0]?.id || '');
  const [category, setCategory] = useState('Plumbing');
  const [priority, setPriority] = useState('Medium');
  const [title, setTitle] = useState('');

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        const t = tenants.find((x) => x.id === tid);
        onSubmit({
          id: `MNT-${Math.floor(104 + Math.random() * 800)}`,
          tenantId: tid,
          unitId: t.unitId,
          category,
          priority,
          title,
          status: 'Open',
          assignee: 'Unassigned',
          cost: 0,
          createdAt: '2026-12-10',
        });
      }}
    >
      <div className="form-group">
        <label>Tenant</label>
        <select value={tid} disabled={role === 'tenant'} onChange={(e) => setTid(e.target.value)}>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({getUnit(t.unitId).name})</option>
          ))}
        </select>
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>Plumbing</option><option>Electrical</option><option>Appliance</option><option>Structural</option>
          </select>
        </div>
        <div className="form-group">
          <label>Priority</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option>Low</option><option>Medium</option><option>High</option><option>Emergency</option>
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Issue Title</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Describe the issue briefly..." required />
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Submit Ticket</button>
      </div>
    </form>
  );
}

function TenantForm({ units, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 98');
  const [email, setEmail] = useState('');
  const [unitId, setUnitId] = useState(units[0]?.id || '');

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          id: `T-${Math.floor(10 + Math.random() * 90)}`,
          name,
          phone,
          email,
          unitId,
          moveIn: '2026-12-10',
          status: 'Active',
          noticeDate: null,
          plannedMoveOut: null,
        });
      }}
    >
      <div className="form-group"><label>Full Name</label><input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Sneha Verma" /></div>
      <div className="form-row-2">
        <div className="form-group"><label>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
        <div className="form-group"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" /></div>
      </div>
      <div className="form-group">
        <label>Assign Unit</label>
        <select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
          {units.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.config} — {u.status})</option>)}
        </select>
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Add Tenant</button>
      </div>
    </form>
  );
}

function UnitForm({ unitsCount, onClose, onSubmit }) {
  const [property, setProperty] = useState('Greenview Residency');
  const [name, setName] = useState('');
  const [preset, setPreset] = useState('1BHK|Monthly Rental|10000');

  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        const [config, agreementType, amt] = preset.split('|');
        onSubmit({
          id: `U-${300 + unitsCount + 1}`,
          property,
          name,
          config,
          agreementType,
          defaultAmount: Number(amt),
          status: 'Vacant',
        });
      }}
    >
      <div className="form-group"><label>Property Name</label><input value={property} onChange={(e) => setProperty(e.target.value)} required /></div>
      <div className="form-row-2">
        <div className="form-group"><label>Unit Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Flat 302" required /></div>
        <div className="form-group">
          <label>Configuration & Mode</label>
          <select value={preset} onChange={(e) => setPreset(e.target.value)}>
            <option value="1BHK|Monthly Rental|10000">1BHK — Monthly Rental (₹10,000)</option>
            <option value="2BHK|Monthly Rental|20000">2BHK — Monthly Rental (₹20,000)</option>
            <option value="3BHK|Monthly Rental|30000">3BHK — Monthly Rental (₹30,000)</option>
            <option value="2BHK House|Lump-Sum Lease|500000">2BHK House — Lease (₹5,00,000)</option>
          </select>
        </div>
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Add Unit</button>
      </div>
    </form>
  );
}


function EditTenantForm({ tenant, onClose, onSubmit }) {
  const [name, setName] = useState(tenant?.name || '');
  const [phone, setPhone] = useState(tenant?.phone || '');
  const [email, setEmail] = useState(tenant?.email || '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSubmit({ id: tenant.id, name: name.trim(), phone: phone.trim(), email: email.trim() });
      }}
    >
      <div className="modal-header">
        <h3>Edit Tenant Details</h3>
        <button type="button" className="btn-icon" onClick={onClose}>✕</button>
      </div>
      <div className="form-grid">
        <div className="form-field">
          <label>Tenant Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="form-field">
          <label>Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="form-field">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
      <div className="form-actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Save Changes</button>
      </div>
    </form>
  );
}
