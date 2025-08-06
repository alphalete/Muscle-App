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
import { Users, DollarSign, Calendar, TrendingUp, Plus, UserPlus, CreditCard, AlertCircle, Clock, Settings, Eye, History } from "lucide-react";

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
  const [membershipPlans, setMembershipPlans] = useState([]);
  const [billingCycles, setBillingCycles] = useState([]);
  const [unpaidCycles, setUnpaidCycles] = useState([]);
  const [payments, setPayments] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isLoading, setIsLoading] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedBillingCycle, setSelectedBillingCycle] = useState(null);

  // Form states
  const [memberForm, setMemberForm] = useState({
    name: "",
    phone: "",
    email: "",
    joinDate: new Date().toISOString().split('T')[0],
    planId: "",
    notes: ""
  });

  const [planForm, setPlanForm] = useState({
    name: "",
    description: "",
    amount: "",
    intervalDays: 30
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

  const fetchMembershipPlans = async () => {
    try {
      const response = await axios.get(`${API}/membership-plans`);
      setMembershipPlans(response.data);
    } catch (error) {
      console.error('Error fetching membership plans:', error);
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

  const fetchMemberDetail = async (memberId) => {
    try {
      const response = await axios.get(`${API}/members/${memberId}`);
      setSelectedMember(response.data);
    } catch (error) {
      console.error('Error fetching member detail:', error);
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

  const fetchBillingCycleDetail = async (cycleId) => {
    try {
      const response = await axios.get(`${API}/billing-cycles/${cycleId}`);
      setSelectedBillingCycle(response.data);
    } catch (error) {
      console.error('Error fetching billing cycle detail:', error);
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

  // Create membership plan
  const handleCreatePlan = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await axios.post(`${API}/membership-plans`, {
        ...planForm,
        amount: parseFloat(planForm.amount),
        intervalDays: parseInt(planForm.intervalDays)
      });
      setPlanForm({
        name: "",
        description: "",
        amount: "",
        intervalDays: 30
      });
      await fetchMembershipPlans();
    } catch (error) {
      console.error('Error creating plan:', error);
    }
    setIsLoading(false);
  };

  // Update membership plan
  const handleUpdatePlan = async (e) => {
    e.preventDefault();
    if (!editingPlan) return;
    setIsLoading(true);
    try {
      await axios.put(`${API}/membership-plans/${editingPlan.id}`, {
        ...planForm,
        amount: parseFloat(planForm.amount),
        intervalDays: parseInt(planForm.intervalDays)
      });
      setPlanForm({
        name: "",
        description: "",
        amount: "",
        intervalDays: 30
      });
      setEditingPlan(null);
      await fetchMembershipPlans();
    } catch (error) {
      console.error('Error updating plan:', error);
    }
    setIsLoading(false);
  };

  // Start editing a plan
  const startEditingPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      description: plan.description,
      amount: plan.amount.toString(),
      intervalDays: plan.intervalDays
    });
  };

  // Cancel editing
  const cancelEditingPlan = () => {
    setEditingPlan(null);
    setPlanForm({
      name: "",
      description: "",
      amount: "",
      intervalDays: 30
    });
  };

  // Create member
  const handleCreateMember = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await axios.post(`${API}/members`, memberForm);
      setMemberForm({
        name: "",
        phone: "",
        email: "",
        joinDate: new Date().toISOString().split('T')[0],
        planId: "",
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
      if (selectedBillingCycle) {
        await fetchBillingCycleDetail(selectedBillingCycle.cycle.id);
      }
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
    fetchMembershipPlans();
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

  const getPlanName = (planId) => {
    const plan = membershipPlans.find(p => p.id === planId);
    return plan?.name || 'Unknown Plan';
  };

  const formatInterval = (days) => {
    if (days === 30) return 'Monthly';
    if (days === 90) return 'Quarterly';
    if (days === 365) return 'Yearly';
    return `${days} days`;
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
              <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">Membership Plans</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="plans" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Plans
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
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusBadgeColor(cycle.status)}>
                          {cycle.status}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            fetchBillingCycleDetail(cycle.id);
                            setActiveTab("billing");
                          }}
                        >
                          <Eye className="w-3 h-3" />
                        </Button>
                      </div>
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

          {/* Membership Plans Tab */}
          <TabsContent value="plans" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Membership Plans</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Plan
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Create Membership Plan</DialogTitle>
                    <DialogDescription>
                      Define a new membership plan with pricing and billing interval.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreatePlan} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="planName">Plan Name</Label>
                      <Input
                        id="planName"
                        value={planForm.name}
                        onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                        placeholder="e.g., Premium Membership"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={planForm.description}
                        onChange={(e) => setPlanForm({...planForm, description: e.target.value})}
                        placeholder="Plan features and benefits..."
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="amount">Amount ($)</Label>
                        <Input
                          id="amount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={planForm.amount}
                          onChange={(e) => setPlanForm({...planForm, amount: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="intervalDays">Billing Interval</Label>
                        <Select 
                          value={planForm.intervalDays.toString()} 
                          onValueChange={(value) => setPlanForm({...planForm, intervalDays: parseInt(value)})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="30">Monthly (30 days)</SelectItem>
                            <SelectItem value="90">Quarterly (90 days)</SelectItem>
                            <SelectItem value="365">Yearly (365 days)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Creating..." : "Create Plan"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {membershipPlans.map((plan) => (
                <Card key={plan.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold">{plan.name}</h3>
                        <p className="text-sm text-gray-600">{plan.description}</p>
                        <div className="text-lg font-bold text-green-600">
                          {formatCurrency(plan.amount)} / {formatInterval(plan.intervalDays)}
                        </div>
                      </div>
                      <div className="text-right">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => startEditingPlan(plan)}
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Edit Plan Modal */}
            {editingPlan && (
              <Dialog open={!!editingPlan} onOpenChange={() => cancelEditingPlan()}>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Edit Membership Plan</DialogTitle>
                    <DialogDescription>
                      Update the membership plan details.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleUpdatePlan} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="editPlanName">Plan Name</Label>
                      <Input
                        id="editPlanName"
                        value={planForm.name}
                        onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                        placeholder="e.g., Premium Membership"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="editDescription">Description</Label>
                      <Textarea
                        id="editDescription"
                        value={planForm.description}
                        onChange={(e) => setPlanForm({...planForm, description: e.target.value})}
                        placeholder="Plan features and benefits..."
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="editAmount">Amount ($)</Label>
                        <Input
                          id="editAmount"
                          type="number"
                          step="0.01"
                          min="0"
                          value={planForm.amount}
                          onChange={(e) => setPlanForm({...planForm, amount: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="editIntervalDays">Billing Interval</Label>
                        <Select 
                          value={planForm.intervalDays.toString()} 
                          onValueChange={(value) => setPlanForm({...planForm, intervalDays: parseInt(value)})}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="30">Monthly (30 days)</SelectItem>
                            <SelectItem value="90">Quarterly (90 days)</SelectItem>
                            <SelectItem value="365">Yearly (365 days)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" className="flex-1" disabled={isLoading}>
                        {isLoading ? "Updating..." : "Update Plan"}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={cancelEditingPlan}
                        disabled={isLoading}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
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
                      Create a new member account with a membership plan.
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
                        <Label htmlFor="planId">Membership Plan</Label>
                        <Select 
                          value={memberForm.planId} 
                          onValueChange={(value) => setMemberForm({...memberForm, planId: value})}
                          required
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a plan" />
                          </SelectTrigger>
                          <SelectContent>
                            {membershipPlans.map((plan) => (
                              <SelectItem key={plan.id} value={plan.id}>
                                {plan.name} - {formatCurrency(plan.amount)}/{formatInterval(plan.intervalDays)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
                const plan = memberData.plan;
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
                            Joined: {formatDate(member.joinDate)} • Plan: {plan?.name || 'Unknown'}
                          </div>
                        </div>
                        <div className="text-right flex flex-col gap-1">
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
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              fetchMemberDetail(member.id);
                            }}
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Details
                          </Button>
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

            {/* Member Detail Modal */}
            {selectedMember && (
              <Dialog open={!!selectedMember} onOpenChange={() => setSelectedMember(null)}>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle>{selectedMember.member.name} - Member Details</DialogTitle>
                    <DialogDescription>
                      Complete member information and billing history
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Contact Information</Label>
                        <div className="text-sm space-y-1 mt-1">
                          <div>{selectedMember.member.email}</div>
                          <div>{selectedMember.member.phone}</div>
                        </div>
                      </div>
                      <div>
                        <Label>Membership Plan</Label>
                        <div className="text-sm mt-1">
                          <div className="font-semibold">{selectedMember.plan.name}</div>
                          <div>{formatCurrency(selectedMember.plan.amount)} / {formatInterval(selectedMember.plan.intervalDays)}</div>
                        </div>
                      </div>
                    </div>
                    
                    {selectedMember.currentCycle && (
                      <div>
                        <Label>Current Billing Cycle</Label>
                        <div className="mt-1 p-3 bg-gray-50 rounded">
                          <div className="flex justify-between items-center">
                            <div>
                              <div>Due: {formatDate(selectedMember.currentCycle.dueDate)}</div>
                              <div>Amount: {formatCurrency(selectedMember.currentCycle.amountDue)}</div>
                            </div>
                            <Badge className={getStatusBadgeColor(selectedMember.currentCycle.status)}>
                              {selectedMember.currentCycle.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <Label>Billing History</Label>
                      <div className="mt-1 space-y-2 max-h-64 overflow-y-auto">
                        {selectedMember.billingHistory.map((cycle) => (
                          <div key={cycle.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <div className="text-sm">
                              <div>{formatDate(cycle.startDate)} - {formatDate(cycle.dueDate)}</div>
                              <div>{formatCurrency(cycle.amountDue)}</div>
                            </div>
                            <Badge className={getStatusBadgeColor(cycle.status)}>
                              {cycle.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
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
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusBadgeColor(cycle.status)}>
                          {cycle.status}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => fetchBillingCycleDetail(cycle.id)}
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Billing Cycle Detail Modal */}
            {selectedBillingCycle && (
              <Dialog open={!!selectedBillingCycle} onOpenChange={() => setSelectedBillingCycle(null)}>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle>Billing Cycle Details</DialogTitle>
                    <DialogDescription>
                      Complete billing cycle information and payment history
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Member</Label>
                        <div className="text-sm mt-1 font-semibold">
                          {selectedBillingCycle.member?.name || 'Unknown'}
                        </div>
                      </div>
                      <div>
                        <Label>Status</Label>
                        <div className="mt-1">
                          <Badge className={getStatusBadgeColor(selectedBillingCycle.cycle.status)}>
                            {selectedBillingCycle.cycle.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label>Start Date</Label>
                        <div className="text-sm mt-1">{formatDate(selectedBillingCycle.cycle.startDate)}</div>
                      </div>
                      <div>
                        <Label>Due Date</Label>
                        <div className="text-sm mt-1">{formatDate(selectedBillingCycle.cycle.dueDate)}</div>
                      </div>
                      <div>
                        <Label>Amount Due</Label>
                        <div className="text-sm mt-1 font-semibold">{formatCurrency(selectedBillingCycle.cycle.amountDue)}</div>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <Label>Payments ({selectedBillingCycle.payments.length})</Label>
                        <div className="text-sm">
                          Total Paid: <span className="font-semibold">{formatCurrency(selectedBillingCycle.totalPaid)}</span>
                        </div>
                      </div>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {selectedBillingCycle.payments.map((payment) => (
                          <div key={payment.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <div className="text-sm">
                              <div className="font-semibold">{formatCurrency(payment.amount)}</div>
                              <div className="text-gray-600">{formatDate(payment.date)}</div>
                            </div>
                            <div className="text-sm text-gray-600">
                              {payment.method}
                            </div>
                          </div>
                        ))}
                        {selectedBillingCycle.payments.length === 0 && (
                          <div className="text-center py-4 text-gray-500 text-sm">
                            No payments recorded yet
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t">
                      <Button 
                        className="w-full"
                        onClick={() => {
                          setPaymentForm({
                            ...paymentForm,
                            billingCycleId: selectedBillingCycle.cycle.id
                          });
                          setActiveTab("payments");
                          setSelectedBillingCycle(null);
                        }}
                      >
                        Add Payment for this Cycle
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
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
              {payments.map((payment) => (
                <Card key={payment.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold">{formatCurrency(payment.amount)}</h3>
                        <div className="text-sm text-gray-600">
                          {payment.method} • {formatDate(payment.date)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-green-600">Recorded</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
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