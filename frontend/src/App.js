import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Badge } from "./components/ui/badge";
import { Textarea } from "./components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Users, DollarSign, Calendar, TrendingUp, Plus, UserPlus, CreditCard, AlertCircle, Clock } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [dashboardStats, setDashboardStats] = useState({
    totalMembers: 0,
    activeBillingCycles: 0,
    monthlyRevenue: 0,
    overdueCycles: 0,
    unpaidAmount: 0
  });
  const [members, setMembers] = useState([]);
  const [billingCycles, setBillingCycles] = useState([]);
  const [unpaidCycles, setUnpaidCycles] = useState([]);
  const [payments, setPayments] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [memberForm, setMemberForm] = useState({
    name: "",
    phone: "",
    email: "",
    joinDate: new Date().toISOString().split('T')[0],
    billingIntervalDays: 30,
    notes: ""
  });
  
  const [paymentForm, setPaymentForm] = useState({
    billingCycleId: "",
    amount: "",
    date: new Date().toISOString().split('T')[0],
    method: "Cash"
  });

  const [leadForm, setLeadForm] = useState({
    name: "",
    phone: "",
    email: "",
    source: "",
    status: "New",
    followUpDate: new Date().toISOString().split('T')[0],
    notes: ""
  });

  // Fetch functions
  const fetchDashboardStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`);
      setDashboardStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await axios.get(`${API}/members`);
      setMembers(response.data);
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  };

  const fetchBillingCycles = async () => {
    try {
      const response = await axios.get(`${API}/billing-cycles`);
      setBillingCycles(response.data);
    } catch (error) {
      console.error('Error fetching billing cycles:', error);
    }
  };

  const fetchUnpaidCycles = async () => {
    try {
      const response = await axios.get(`${API}/billing-cycles/unpaid`);
      setUnpaidCycles(response.data);
    } catch (error) {
      console.error('Error fetching unpaid cycles:', error);
    }
  };

  const fetchPayments = async () => {
    try {
      const response = await axios.get(`${API}/payments`);
      setPayments(response.data);
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API}/leads`);
      setLeads(response.data);
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  // Create member
  const handleCreateMember = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await axios.post(`${API}/members`, {
        ...memberForm,
        billingIntervalDays: parseInt(memberForm.billingIntervalDays)
      });
      setMemberForm({
        name: "",
        phone: "",
        email: "",
        joinDate: new Date().toISOString().split('T')[0],
        billingIntervalDays: 30,
        notes: ""
      });
      await fetchMembers();
      await fetchDashboardStats();
      await fetchUnpaidCycles();
    } catch (error) {
      console.error('Error creating member:', error);
    }
    setIsLoading(false);
  };

  // Create payment
  const handleCreatePayment = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await axios.post(`${API}/payments`, {
        ...paymentForm,
        amount: parseFloat(paymentForm.amount)
      });
      setPaymentForm({
        billingCycleId: "",
        amount: "",
        date: new Date().toISOString().split('T')[0],
        method: "Cash"
      });
      await fetchPayments();
      await fetchDashboardStats();
      await fetchUnpaidCycles();
      await fetchBillingCycles();
    } catch (error) {
      console.error('Error creating payment:', error);
    }
    setIsLoading(false);
  };

  // Create lead
  const handleCreateLead = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await axios.post(`${API}/leads`, leadForm);
      setLeadForm({
        name: "",
        phone: "",
        email: "",
        source: "",
        status: "New",
        followUpDate: new Date().toISOString().split('T')[0],
        notes: ""
      });
      await fetchLeads();
    } catch (error) {
      console.error('Error creating lead:', error);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchDashboardStats();
    fetchMembers();
    fetchBillingCycles();
    fetchUnpaidCycles();
    fetchPayments();
    fetchLeads();
  }, []);

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'Paid': return 'bg-green-100 text-green-800';
      case 'Unpaid': return 'bg-red-100 text-red-800';
      case 'Partially Paid': return 'bg-yellow-100 text-yellow-800';
      case 'Overdue': return 'bg-red-100 text-red-800 border-red-300';
      case 'New': return 'bg-blue-100 text-blue-800';
      case 'Contacted': return 'bg-yellow-100 text-yellow-800';
      case 'Converted': return 'bg-green-100 text-green-800';
      case 'Lost': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getMemberName = (memberId) => {
    const member = members.find(m => m.member?.id === memberId);
    return member?.member?.name || 'Unknown Member';
  };

  const getCycleInfo = (cycleId) => {
    const cycle = [...billingCycles, ...unpaidCycles].find(c => c.id === cycleId);
    return cycle || null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">GC</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900">GymCore</h1>
              <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">Billing System</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="members" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Members
            </TabsTrigger>
            <TabsTrigger value="billing" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Billing
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Payments
            </TabsTrigger>
            <TabsTrigger value="leads" className="flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Leads
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Members</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardStats.totalMembers}</div>
                  <p className="text-xs text-muted-foreground">Active memberships</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Billing</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{dashboardStats.activeBillingCycles}</div>
                  <p className="text-xs text-muted-foreground">Ongoing cycles</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(dashboardStats.monthlyRevenue)}</div>
                  <p className="text-xs text-muted-foreground">Current month</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                  <AlertCircle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{dashboardStats.overdueCycles}</div>
                  <p className="text-xs text-muted-foreground">Need attention</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Unpaid Amount</CardTitle>
                  <Clock className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">{formatCurrency(dashboardStats.unpaidAmount)}</div>
                  <p className="text-xs text-muted-foreground">Pending collection</p>
                </CardContent>
              </Card>
            </div>

            {/* Unpaid Cycles Dashboard */}
            <Card>
              <CardHeader>
                <CardTitle>Unpaid Billing Cycles</CardTitle>
                <CardDescription>Members with outstanding payments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {unpaidCycles.slice(0, 10).map((cycle) => (
                    <div key={cycle.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium">{getMemberName(cycle.memberId)}</div>
                        <div className="text-sm text-gray-600">
                          Due: {formatDate(cycle.dueDate)} • {formatCurrency(cycle.amountDue)}
                        </div>
                      </div>
                      <Badge className={getStatusBadgeColor(cycle.status)}>
                        {cycle.status}
                      </Badge>
                    </div>
                  ))}
                  {unpaidCycles.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      🎉 All billing cycles are up to date!
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Members</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Member
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add New Member</DialogTitle>
                    <DialogDescription>
                      Enter member information to create a new account with billing cycle.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateMember} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={memberForm.name}
                          onChange={(e) => setMemberForm({...memberForm, name: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          value={memberForm.phone}
                          onChange={(e) => setMemberForm({...memberForm, phone: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={memberForm.email}
                        onChange={(e) => setMemberForm({...memberForm, email: e.target.value})}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="joinDate">Join Date</Label>
                        <Input
                          id="joinDate"
                          type="date"
                          value={memberForm.joinDate}
                          onChange={(e) => setMemberForm({...memberForm, joinDate: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="billingIntervalDays">Billing Interval (Days)</Label>
                        <Input
                          id="billingIntervalDays"
                          type="number"
                          min="1"
                          value={memberForm.billingIntervalDays}
                          onChange={(e) => setMemberForm({...memberForm, billingIntervalDays: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        value={memberForm.notes}
                        onChange={(e) => setMemberForm({...memberForm, notes: e.target.value})}
                        placeholder="Any additional notes..."
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Creating..." : "Create Member"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {members.map((memberData) => {
                const member = memberData.member;
                const currentCycle = memberData.currentCycle;
                return (
                  <Card key={member.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold">{member.name}</h3>
                          <div className="text-sm text-gray-600">
                            {member.email} • {member.phone}
                          </div>
                          <div className="text-xs text-gray-500">
                            Joined: {formatDate(member.joinDate)} • Billing: {member.billingIntervalDays} days
                          </div>
                        </div>
                        <div className="text-right">
                          {currentCycle ? (
                            <div className="space-y-1">
                              <Badge className={getStatusBadgeColor(currentCycle.status)}>
                                {currentCycle.status}
                              </Badge>
                              <div className="text-xs text-gray-500">
                                Due: {formatDate(currentCycle.dueDate)}
                              </div>
                            </div>
                          ) : (
                            <Badge className="bg-green-100 text-green-800">All Paid</Badge>
                          )}
                        </div>
                      </div>
                      {member.notes && (
                        <div className="mt-2 text-sm text-gray-600">
                          <strong>Notes:</strong> {member.notes}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Billing Cycles</h2>
            </div>

            <div className="grid gap-4">
              {billingCycles.map((cycle) => (
                <Card key={cycle.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold">{getMemberName(cycle.memberId)}</h3>
                        <div className="text-sm text-gray-600">
                          {formatCurrency(cycle.amountDue)} • {formatDate(cycle.startDate)} to {formatDate(cycle.dueDate)}
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusBadgeColor(cycle.status)}>
                          {cycle.status}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Payments</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Record Payment
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Record Payment</DialogTitle>
                    <DialogDescription>
                      Record a payment for a billing cycle.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreatePayment} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="billingCycleId">Billing Cycle</Label>
                      <Select 
                        value={paymentForm.billingCycleId} 
                        onValueChange={(value) => setPaymentForm({...paymentForm, billingCycleId: value})}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a billing cycle" />
                        </SelectTrigger>
                        <SelectContent>
                          {unpaidCycles.map((cycle) => (
                            <SelectItem key={cycle.id} value={cycle.id}>
                              {getMemberName(cycle.memberId)} - Due: {formatDate(cycle.dueDate)} ({formatCurrency(cycle.amountDue)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="amount">Amount ($)</Label>
                        <Input
                          id="amount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={paymentForm.amount}
                          onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="method">Payment Method</Label>
                        <Select 
                          value={paymentForm.method} 
                          onValueChange={(value) => setPaymentForm({...paymentForm, method: value})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Cash">Cash</SelectItem>
                            <SelectItem value="Card">Card</SelectItem>
                            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date">Payment Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={paymentForm.date}
                        onChange={(e) => setPaymentForm({...paymentForm, date: e.target.value})}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Recording..." : "Record Payment"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {payments.map((payment) => {
                const cycleInfo = getCycleInfo(payment.billingCycleId);
                return (
                  <Card key={payment.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold">{formatCurrency(payment.amount)}</h3>
                          <div className="text-sm text-gray-600">
                            {cycleInfo ? getMemberName(cycleInfo.memberId) : 'Unknown'} • {payment.method}
                          </div>
                          <div className="text-xs text-gray-500">
                            Payment Date: {formatDate(payment.date)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-green-600">Recorded</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Leads Tab - unchanged */}
          <TabsContent value="leads" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Leads</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Lead
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add New Lead</DialogTitle>
                    <DialogDescription>
                      Add a potential new member to follow up with.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateLead} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="leadName">Name</Label>
                        <Input
                          id="leadName"
                          value={leadForm.name}
                          onChange={(e) => setLeadForm({...leadForm, name: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="leadPhone">Phone</Label>
                        <Input
                          id="leadPhone"
                          value={leadForm.phone}
                          onChange={(e) => setLeadForm({...leadForm, phone: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="leadEmail">Email</Label>
                      <Input
                        id="leadEmail"
                        type="email"
                        value={leadForm.email}
                        onChange={(e) => setLeadForm({...leadForm, email: e.target.value})}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="source">Source</Label>
                        <Input
                          id="source"
                          value={leadForm.source}
                          onChange={(e) => setLeadForm({...leadForm, source: e.target.value})}
                          placeholder="e.g., Website, Referral, Walk-in"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="leadStatus">Status</Label>
                        <Select 
                          value={leadForm.status} 
                          onValueChange={(value) => setLeadForm({...leadForm, status: value})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="New">New</SelectItem>
                            <SelectItem value="Contacted">Contacted</SelectItem>
                            <SelectItem value="Converted">Converted</SelectItem>
                            <SelectItem value="Lost">Lost</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="followUpDate">Follow-up Date</Label>
                      <Input
                        id="followUpDate"
                        type="date"
                        value={leadForm.followUpDate}
                        onChange={(e) => setLeadForm({...leadForm, followUpDate: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="leadNotes">Notes</Label>
                      <Textarea
                        id="leadNotes"
                        value={leadForm.notes}
                        onChange={(e) => setLeadForm({...leadForm, notes: e.target.value})}
                        placeholder="Lead details, interests, etc..."
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Adding..." : "Add Lead"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {leads.map((lead) => (
                <Card key={lead.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold">{lead.name}</h3>
                        <div className="text-sm text-gray-600">
                          {lead.email} • {lead.phone}
                        </div>
                        <div className="text-xs text-gray-500">
                          Source: {lead.source} | Follow-up: {formatDate(lead.followUpDate)}
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={getStatusBadgeColor(lead.status)}>
                          {lead.status}
                        </Badge>
                      </div>
                    </div>
                    {lead.notes && (
                      <div className="mt-2 text-sm text-gray-600">
                        <strong>Notes:</strong> {lead.notes}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;