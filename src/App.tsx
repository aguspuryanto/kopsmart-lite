/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  PiggyBank, 
  HandCoins, 
  FileText, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  UserCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
type Role = 'admin' | 'staff' | 'member';

interface User {
  id: number;
  username: string;
  full_name: string;
  role: Role;
}

interface Member extends User {
  member_id: number;
  address: string;
  phone: string;
  identity_number: string;
  status: string;
}

interface Saving {
  id: number;
  type: 'pokok' | 'wajib' | 'sukarela';
  amount: number;
  date: string;
}

interface Loan {
  id: number;
  amount: number;
  interest_rate: number;
  tenor: number;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  created_at: string;
  member_name?: string;
}

interface Transaction {
  id: number;
  type: string;
  amount: number;
  description: string;
  date: string;
  full_name?: string;
}

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', type = 'button' as any, disabled = false }: any) => {
  const base = "px-4 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50";
  const variants = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700",
    secondary: "bg-slate-100 text-slate-700 hover:bg-slate-200",
    danger: "bg-red-50 text-red-600 hover:bg-red-100",
    outline: "border border-slate-200 text-slate-600 hover:bg-slate-50"
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${variants[variant as keyof typeof variants]} ${className}`}>
      {children}
    </button>
  );
};

const Card = ({ children, className = "" }: any) => (
  <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm p-6 ${className}`}>
    {children}
  </div>
);

const Input = ({ label, ...props }: any) => (
  <div className="space-y-1">
    {label && <label className="text-sm font-medium text-slate-600">{label}</label>}
    <input 
      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
      {...props}
    />
  </div>
);

const Badge = ({ children, variant = 'neutral' }: any) => {
  const variants = {
    neutral: "bg-slate-100 text-slate-600",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-blue-100 text-blue-700"
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant as keyof typeof variants]}`}>
      {children}
    </span>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'login' | 'register' | 'dashboard'>('login');
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Form States
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [regData, setRegData] = useState({ 
    username: '', password: '', full_name: '', address: '', phone: '', identity_number: '' 
  });

  // Data States
  const [summary, setSummary] = useState<any>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [mySavings, setMySavings] = useState<Saving[]>([]);
  const [myLoans, setMyLoans] = useState<Loan[]>([]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, activeTab]);

  const fetchData = async () => {
    try {
      if (user?.role === 'admin' || user?.role === 'staff') {
        const [sumRes, memRes, loanRes] = await Promise.all([
          fetch('/api/reports/summary'),
          fetch('/api/members'),
          fetch('/api/loans')
        ]);
        setSummary(await sumRes.json());
        setMembers(await memRes.json());
        setLoans(await loanRes.json());
      } else if (user?.role === 'member') {
        // Get member details first to get member_id
        const memRes = await fetch(`/api/members/${user.id}`);
        const memberData = await memRes.json();
        
        const [savRes, loanRes] = await Promise.all([
          fetch(`/api/savings/${memberData.member_id}`),
          fetch(`/api/loans/member/${memberData.member_id}`)
        ]);
        setMySavings(await savRes.json());
        setMyLoans(await loanRes.json());
      }
    } catch (err) {
      console.error("Fetch error:", err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loginData)
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setView('dashboard');
    } else {
      alert(data.message);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(regData)
    });
    const data = await res.json();
    if (data.success) {
      alert("Registration successful! Please login.");
      setView('login');
    } else {
      alert(data.message);
    }
  };

  const updateLoanStatus = async (id: number, status: string) => {
    await fetch(`/api/loans/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchData();
  };

  const applyLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const memRes = await fetch(`/api/members/${user?.id}`);
    const memberData = await memRes.json();

    await fetch('/api/loans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        member_id: memberData.member_id,
        amount: formData.get('amount'),
        interest_rate: 1.5, // Fixed for demo
        tenor: formData.get('tenor')
      })
    });
    alert("Loan application submitted!");
    setActiveTab('my-loans');
  };

  const depositSaving = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const memRes = await fetch(`/api/members/${user?.id}`);
    const memberData = await memRes.json();

    await fetch('/api/savings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        member_id: memberData.member_id,
        type: formData.get('type'),
        amount: formData.get('amount')
      })
    });
    alert("Saving deposit successful!");
    setActiveTab('my-savings');
  };

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-600 text-white mb-4 shadow-lg shadow-emerald-200">
              <PiggyBank size={32} />
            </div>
            <h1 className="text-3xl font-bold text-slate-900">KopSmart</h1>
            <p className="text-slate-500">Digital Cooperative Solution</p>
          </div>
          
          <Card>
            <form onSubmit={handleLogin} className="space-y-4">
              <Input 
                label="Username" 
                placeholder="Enter your username"
                value={loginData.username}
                onChange={(e: any) => setLoginData({ ...loginData, username: e.target.value })}
                required
              />
              <Input 
                label="Password" 
                type="password" 
                placeholder="••••••••"
                value={loginData.password}
                onChange={(e: any) => setLoginData({ ...loginData, password: e.target.value })}
                required
              />
              <Button type="submit" className="w-full">Sign In</Button>
            </form>
            <div className="mt-6 text-center text-sm text-slate-500">
              Don't have an account? {' '}
              <button onClick={() => setView('register')} className="text-emerald-600 font-semibold hover:underline">
                Register as Member
              </button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (view === 'register') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg"
        >
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Join KopSmart</h1>
            <p className="text-slate-500">Start your financial journey with us</p>
          </div>
          
          <Card>
            <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Input 
                  label="Full Name" 
                  placeholder="John Doe"
                  value={regData.full_name}
                  onChange={(e: any) => setRegData({ ...regData, full_name: e.target.value })}
                  required
                />
              </div>
              <Input 
                label="Username" 
                placeholder="johndoe"
                value={regData.username}
                onChange={(e: any) => setRegData({ ...regData, username: e.target.value })}
                required
              />
              <Input 
                label="Password" 
                type="password" 
                placeholder="••••••••"
                value={regData.password}
                onChange={(e: any) => setRegData({ ...regData, password: e.target.value })}
                required
              />
              <Input 
                label="Identity Number (KTP)" 
                placeholder="3201..."
                value={regData.identity_number}
                onChange={(e: any) => setRegData({ ...regData, identity_number: e.target.value })}
                required
              />
              <Input 
                label="Phone Number" 
                placeholder="0812..."
                value={regData.phone}
                onChange={(e: any) => setRegData({ ...regData, phone: e.target.value })}
                required
              />
              <div className="md:col-span-2">
                <Input 
                  label="Address" 
                  placeholder="Street name, City..."
                  value={regData.address}
                  onChange={(e: any) => setRegData({ ...regData, address: e.target.value })}
                  required
                />
              </div>
              <div className="md:col-span-2 pt-2">
                <Button type="submit" className="w-full">Create Account</Button>
              </div>
            </form>
            <div className="mt-6 text-center text-sm text-slate-500">
              Already have an account? {' '}
              <button onClick={() => setView('login')} className="text-emerald-600 font-semibold hover:underline">
                Sign In
              </button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  const SidebarItem = ({ icon: Icon, label, id, active }: any) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active 
          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' 
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(amount);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-100 transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static`}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <PiggyBank size={24} />
            </div>
            <span className="text-xl font-bold text-slate-900">KopSmart</span>
          </div>

          <nav className="flex-1 space-y-2">
            {user?.role !== 'member' ? (
              <>
                <SidebarItem icon={LayoutDashboard} label="Overview" id="overview" active={activeTab === 'overview'} />
                <SidebarItem icon={Users} label="Members" id="members" active={activeTab === 'members'} />
                <SidebarItem icon={HandCoins} label="Loans" id="loans" active={activeTab === 'loans'} />
                <SidebarItem icon={FileText} label="Reports" id="reports" active={activeTab === 'reports'} />
              </>
            ) : (
              <>
                <SidebarItem icon={LayoutDashboard} label="My Dashboard" id="overview" active={activeTab === 'overview'} />
                <SidebarItem icon={Wallet} label="My Savings" id="my-savings" active={activeTab === 'my-savings'} />
                <SidebarItem icon={HandCoins} label="My Loans" id="my-loans" active={activeTab === 'my-loans'} />
              </>
            )}
          </nav>

          <div className="pt-6 border-t border-slate-100">
            <div className="flex items-center gap-3 px-4 py-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <UserCircle size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{user?.full_name}</p>
                <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
              </div>
            </div>
            <button 
              onClick={() => setUser(null)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 transition-all"
            >
              <LogOut size={20} />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white border-bottom border-slate-100 px-8 py-4 flex items-center justify-between sticky top-0 z-40">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden p-2 text-slate-500">
            {isSidebarOpen ? <X /> : <Menu />}
          </button>
          <h2 className="text-xl font-bold text-slate-900 capitalize">
            {activeTab.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-4">
            <div className="hidden md:block text-right">
              <p className="text-xs text-slate-500">{new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {user?.role !== 'member' ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <Card className="bg-emerald-600 text-white border-none">
                        <p className="text-emerald-100 text-sm font-medium mb-1">Total Savings</p>
                        <h3 className="text-3xl font-bold">{formatCurrency(summary?.totalSavings || 0)}</h3>
                        <div className="mt-4 flex items-center gap-2 text-emerald-100 text-xs">
                          <ArrowUpRight size={16} />
                          <span>+12.5% from last month</span>
                        </div>
                      </Card>
                      <Card>
                        <p className="text-slate-500 text-sm font-medium mb-1">Active Loans</p>
                        <h3 className="text-3xl font-bold text-slate-900">{formatCurrency(summary?.totalLoans || 0)}</h3>
                        <div className="mt-4 flex items-center gap-2 text-emerald-600 text-xs font-medium">
                          <ArrowUpRight size={16} />
                          <span>8 pending approvals</span>
                        </div>
                      </Card>
                      <Card>
                        <p className="text-slate-500 text-sm font-medium mb-1">Total Members</p>
                        <h3 className="text-3xl font-bold text-slate-900">{summary?.totalMembers || 0}</h3>
                        <div className="mt-4 flex items-center gap-2 text-slate-500 text-xs">
                          <Users size={16} />
                          <span>Active community</span>
                        </div>
                      </Card>
                    </div>

                    <Card>
                      <div className="flex items-center justify-between mb-6">
                        <h4 className="font-bold text-slate-900">Recent Transactions</h4>
                        <Button variant="outline" className="text-xs py-1">View All</Button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                              <th className="pb-4">Member</th>
                              <th className="pb-4">Type</th>
                              <th className="pb-4">Amount</th>
                              <th className="pb-4">Date</th>
                              <th className="pb-4">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {summary?.recentTransactions.map((tx: Transaction) => (
                              <tr key={tx.id} className="text-sm">
                                <td className="py-4 font-medium text-slate-900">{tx.full_name}</td>
                                <td className="py-4 capitalize text-slate-500">{tx.type.replace('_', ' ')}</td>
                                <td className="py-4 font-semibold text-slate-900">{formatCurrency(tx.amount)}</td>
                                <td className="py-4 text-slate-500">{new Date(tx.date).toLocaleDateString()}</td>
                                <td className="py-4">
                                  <Badge variant="success">Completed</Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="bg-emerald-600 text-white border-none">
                        <div className="flex justify-between items-start mb-8">
                          <div>
                            <p className="text-emerald-100 text-sm font-medium mb-1">My Total Balance</p>
                            <h3 className="text-4xl font-bold">
                              {formatCurrency(mySavings.reduce((acc, s) => acc + s.amount, 0))}
                            </h3>
                          </div>
                          <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                            <Wallet size={24} />
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <Button variant="outline" className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20" onClick={() => setActiveTab('my-savings')}>
                            Deposit
                          </Button>
                          <Button variant="outline" className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20">
                            Withdraw
                          </Button>
                        </div>
                      </Card>
                      
                      <Card>
                        <div className="flex justify-between items-start mb-4">
                          <h4 className="font-bold text-slate-900">Active Loan</h4>
                          <Badge variant="info">In Progress</Badge>
                        </div>
                        {myLoans.filter(l => l.status === 'approved').length > 0 ? (
                          <>
                            <p className="text-3xl font-bold text-slate-900 mb-2">
                              {formatCurrency(myLoans.find(l => l.status === 'approved')?.amount || 0)}
                            </p>
                            <div className="w-full bg-slate-100 h-2 rounded-full mb-4 overflow-hidden">
                              <div className="bg-emerald-500 h-full w-1/3"></div>
                            </div>
                            <div className="flex justify-between text-xs text-slate-500">
                              <span>Paid: {formatCurrency(0)}</span>
                              <span>Remaining: {formatCurrency(myLoans.find(l => l.status === 'approved')?.amount || 0)}</span>
                            </div>
                          </>
                        ) : (
                          <div className="py-8 text-center">
                            <p className="text-slate-400 text-sm mb-4">No active loans</p>
                            <Button variant="outline" onClick={() => setActiveTab('my-loans')}>Apply Now</Button>
                          </div>
                        )}
                      </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <Card className="lg:col-span-2">
                        <h4 className="font-bold text-slate-900 mb-6">Recent Activity</h4>
                        <div className="space-y-4">
                          {mySavings.slice(0, 5).map(s => (
                            <div key={s.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-all">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                  <ArrowDownLeft size={20} />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-900 capitalize">{s.type} Saving</p>
                                  <p className="text-xs text-slate-500">{new Date(s.date).toLocaleDateString()}</p>
                                </div>
                              </div>
                              <p className="text-sm font-bold text-emerald-600">+{formatCurrency(s.amount)}</p>
                            </div>
                          ))}
                        </div>
                      </Card>
                      
                      <Card>
                        <h4 className="font-bold text-slate-900 mb-6">Quick Actions</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <button onClick={() => setActiveTab('my-savings')} className="p-4 rounded-2xl bg-blue-50 text-blue-600 flex flex-col items-center gap-2 hover:bg-blue-100 transition-all">
                            <PiggyBank size={24} />
                            <span className="text-xs font-bold">Savings</span>
                          </button>
                          <button onClick={() => setActiveTab('my-loans')} className="p-4 rounded-2xl bg-amber-50 text-amber-600 flex flex-col items-center gap-2 hover:bg-amber-100 transition-all">
                            <HandCoins size={24} />
                            <span className="text-xs font-bold">Loan</span>
                          </button>
                          <button className="p-4 rounded-2xl bg-purple-50 text-purple-600 flex flex-col items-center gap-2 hover:bg-purple-100 transition-all">
                            <FileText size={24} />
                            <span className="text-xs font-bold">Report</span>
                          </button>
                          <button className="p-4 rounded-2xl bg-slate-50 text-slate-600 flex flex-col items-center gap-2 hover:bg-slate-100 transition-all">
                            <Users size={24} />
                            <span className="text-xs font-bold">Profile</span>
                          </button>
                        </div>
                      </Card>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'members' && (
              <motion.div 
                key="members"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold text-slate-900">Member Management</h3>
                  <Button><Plus size={20} /> Add Member</Button>
                </div>
                <Card>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                          <th className="pb-4">Name</th>
                          <th className="pb-4">Identity</th>
                          <th className="pb-4">Phone</th>
                          <th className="pb-4">Status</th>
                          <th className="pb-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {members.map(m => (
                          <tr key={m.id} className="text-sm">
                            <td className="py-4">
                              <p className="font-bold text-slate-900">{m.full_name}</p>
                              <p className="text-xs text-slate-500">@{m.username}</p>
                            </td>
                            <td className="py-4 text-slate-600">{m.identity_number}</td>
                            <td className="py-4 text-slate-600">{m.phone}</td>
                            <td className="py-4">
                              <Badge variant={m.status === 'active' ? 'success' : 'danger'}>{m.status}</Badge>
                            </td>
                            <td className="py-4 text-right">
                              <Button variant="outline" className="text-xs py-1 inline-flex">Details</Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </motion.div>
            )}

            {activeTab === 'loans' && (
              <motion.div 
                key="loans"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <h3 className="text-2xl font-bold text-slate-900">Loan Applications</h3>
                <Card>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                          <th className="pb-4">Member</th>
                          <th className="pb-4">Amount</th>
                          <th className="pb-4">Tenor</th>
                          <th className="pb-4">Date</th>
                          <th className="pb-4">Status</th>
                          <th className="pb-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {loans.map(l => (
                          <tr key={l.id} className="text-sm">
                            <td className="py-4 font-bold text-slate-900">{l.member_name}</td>
                            <td className="py-4 font-semibold text-slate-900">{formatCurrency(l.amount)}</td>
                            <td className="py-4 text-slate-600">{l.tenor} Months</td>
                            <td className="py-4 text-slate-500">{new Date(l.created_at).toLocaleDateString()}</td>
                            <td className="py-4">
                              <Badge variant={
                                l.status === 'approved' ? 'success' : 
                                l.status === 'pending' ? 'warning' : 'danger'
                              }>{l.status}</Badge>
                            </td>
                            <td className="py-4 text-right space-x-2">
                              {l.status === 'pending' && (
                                <>
                                  <button onClick={() => updateLoanStatus(l.id, 'approved')} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">
                                    <CheckCircle2 size={20} />
                                  </button>
                                  <button onClick={() => updateLoanStatus(l.id, 'rejected')} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all">
                                    <XCircle size={20} />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </motion.div>
            )}

            {activeTab === 'my-savings' && (
              <motion.div 
                key="my-savings"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold text-slate-900">My Savings</h3>
                  <Button onClick={() => (document.getElementById('saving-modal') as any).showModal()}>
                    <Plus size={20} /> Deposit Saving
                  </Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {['pokok', 'wajib', 'sukarela'].map(type => (
                    <Card key={type}>
                      <p className="text-slate-500 text-sm font-medium mb-1 capitalize">{type} Saving</p>
                      <h3 className="text-2xl font-bold text-slate-900">
                        {formatCurrency(mySavings.filter(s => s.type === type).reduce((acc, s) => acc + s.amount, 0))}
                      </h3>
                    </Card>
                  ))}
                </div>

                <Card>
                  <h4 className="font-bold text-slate-900 mb-6">Saving History</h4>
                  <div className="space-y-4">
                    {mySavings.map(s => (
                      <div key={s.id} className="flex items-center justify-between p-4 border border-slate-50 rounded-2xl">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <PiggyBank size={24} />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 capitalize">{s.type} Deposit</p>
                            <p className="text-xs text-slate-500">{new Date(s.date).toLocaleString()}</p>
                          </div>
                        </div>
                        <p className="font-bold text-emerald-600">+{formatCurrency(s.amount)}</p>
                      </div>
                    ))}
                  </div>
                </Card>

                <dialog id="saving-modal" className="modal p-0 rounded-2xl shadow-2xl backdrop:bg-slate-900/50">
                  <div className="p-8 w-full max-w-md bg-white">
                    <h3 className="text-xl font-bold mb-6">Deposit Saving</h3>
                    <form onSubmit={depositSaving} className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-600">Saving Type</label>
                        <select name="type" className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                          <option value="pokok">Simpanan Pokok</option>
                          <option value="wajib">Simpanan Wajib</option>
                          <option value="sukarela">Simpanan Sukarela</option>
                        </select>
                      </div>
                      <Input label="Amount (IDR)" name="amount" type="number" placeholder="50000" required />
                      <div className="flex gap-3 pt-4">
                        <Button type="button" variant="secondary" className="flex-1" onClick={() => (document.getElementById('saving-modal') as any).close()}>Cancel</Button>
                        <Button type="submit" className="flex-1">Deposit Now</Button>
                      </div>
                    </form>
                  </div>
                </dialog>
              </motion.div>
            )}

            {activeTab === 'my-loans' && (
              <motion.div 
                key="my-loans"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold text-slate-900">My Loans</h3>
                  <Button onClick={() => (document.getElementById('loan-modal') as any).showModal()}>
                    <Plus size={20} /> Apply for Loan
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {myLoans.map(l => (
                    <Card key={l.id} className="relative overflow-hidden">
                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <p className="text-slate-500 text-sm mb-1">Loan Amount</p>
                          <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(l.amount)}</h3>
                        </div>
                        <Badge variant={
                          l.status === 'approved' ? 'success' : 
                          l.status === 'pending' ? 'warning' : 'danger'
                        }>{l.status}</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold">Tenor</p>
                          <p className="text-sm font-bold text-slate-700">{l.tenor} Months</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold">Interest</p>
                          <p className="text-sm font-bold text-slate-700">{l.interest_rate}% / mo</p>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                        <span className="text-xs text-slate-400">{new Date(l.created_at).toLocaleDateString()}</span>
                        {l.status === 'approved' && (
                          <Button variant="outline" className="text-xs py-1">Pay Installment</Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>

                <dialog id="loan-modal" className="modal p-0 rounded-2xl shadow-2xl backdrop:bg-slate-900/50">
                  <div className="p-8 w-full max-w-md bg-white">
                    <h3 className="text-xl font-bold mb-6">Apply for Loan</h3>
                    <form onSubmit={applyLoan} className="space-y-4">
                      <Input label="Amount (IDR)" name="amount" type="number" placeholder="1000000" required />
                      <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-600">Tenor (Months)</label>
                        <select name="tenor" className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                          <option value="6">6 Months</option>
                          <option value="12">12 Months</option>
                          <option value="24">24 Months</option>
                        </select>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-500">Interest Rate</span>
                          <span className="font-bold text-slate-900">1.5% / month</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-500">Admin Fee</span>
                          <span className="font-bold text-slate-900">Free</span>
                        </div>
                      </div>
                      <div className="flex gap-3 pt-4">
                        <Button type="button" variant="secondary" className="flex-1" onClick={() => (document.getElementById('loan-modal') as any).close()}>Cancel</Button>
                        <Button type="submit" className="flex-1">Submit Application</Button>
                      </div>
                    </form>
                  </div>
                </dialog>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
