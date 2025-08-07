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
import { Users, DollarSign, AlertTriangle, Plus, UserPlus, CreditCard, Eye, History, Settings } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  // Dashboard stats - simplified to match specification
  const [dashboardStats, setDashboardStats] = useState({
    totalMembers: 0,
    unpaidCycles: 0,
    monthlyRevenue: 0
  });

  const [members, setMembers] = useState([]);
  const [membershipPlans, setMembershipPlans] = useState([]);
  const [billingCycles, setBillingCycles] = useState([]);
  const [unpaidCycles, setUnpaidCycles] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isLoading, setIsLoading] = useState(false);

  // Modal states
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedBillingCycle, setSelectedBillingCycle] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [deletingMember, setDeletingMember] = useState(null);
  const [deletingPlan, setDeletingPlan] = useState(null);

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

  // Fetch functions
  const fetchDashboardStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`);
      // Map the response to simplified dashboard stats
      setDashboardStats({
        totalMembers: response.data.totalMembers,
        unpaidCycles: response.data.activeBillingCycles,
        monthlyRevenue: response.data.monthlyRevenue
      });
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

  // Delete member
  const handleDeleteMember = async () => {
    if (!deletingMember) return;
    setIsLoading(true);
    try {
      await axios.delete(`${API}/members/${deletingMember.id}`);
      setDeletingMember(null);
      await fetchMembers();
      await fetchDashboardStats();
      await fetchUnpaidCycles();
    } catch (error) {
      console.error('Error deleting member:', error);
    }
    setIsLoading(false);
  };

  // Delete plan
  const handleDeletePlan = async () => {
    if (!deletingPlan) return;
    setIsLoading(true);
    try {
      await axios.delete(`${API}/membership-plans/${deletingPlan.id}`);
      setDeletingPlan(null);
      await fetchMembershipPlans();
    } catch (error) {
      console.error('Error deleting plan:', error);
      // Show more specific error messages
      if (error.response?.status === 400) {
        alert(error.response.data.detail || 'Cannot delete plan - it is being used by members. Please reassign members to different plans first.');
      } else if (error.response?.status === 404) {
        alert('Plan not found. It may have already been deleted.');
        setDeletingPlan(null);
        await fetchMembershipPlans();
      } else {
        alert('Failed to delete plan. Please try again.');
      }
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

  useEffect(() => {
    fetchDashboardStats();
    fetchMembershipPlans();
    fetchMembers();
    fetchBillingCycles();
    fetchUnpaidCycles();
    fetchPayments();
  }, []);

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'Paid': return 'status-paid';
      case 'Unpaid': return 'status-unpaid';
      case 'Partially Paid': return 'status-partially-paid';
      case 'Overdue': return 'status-overdue';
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

  const formatInterval = (days) => {
    if (days === 30) return 'Monthly';
    if (days === 90) return 'Quarterly';
    if (days === 365) return 'Yearly';
    return `${days} days`;
  };

  return (
    <div className="App">
      {/* Header */}
      <header className="app-header">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="app-logo">
                GC
              </div>
              <h1 className="app-title">GymCore</h1>
              <span className="app-subtitle">Membership Management</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="custom-tabs-list grid w-full grid-cols-5 mb-8">
            <TabsTrigger value="dashboard" className={`custom-tab-trigger ${activeTab === 'dashboard' ? 'active' : ''}`}>
              <Users className="w-4 h-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="members" className={`custom-tab-trigger ${activeTab === 'members' ? 'active' : ''}`}>
              <UserPlus className="w-4 h-4 mr-2" />
              Members
            </TabsTrigger>
            <TabsTrigger value="plans" className={`custom-tab-trigger ${activeTab === 'plans' ? 'active' : ''}`}>
              <Settings className="w-4 h-4 mr-2" />
              Plans
            </TabsTrigger>
            <TabsTrigger value="billing" className={`custom-tab-trigger ${activeTab === 'billing' ? 'active' : ''}`}>
              <CreditCard className="w-4 h-4 mr-2" />
              Billing
            </TabsTrigger>
            <TabsTrigger value="unpaid" className={`custom-tab-trigger ${activeTab === 'unpaid' ? 'active' : ''}`}>
              <AlertTriangle className="w-4 h-4 mr-2" />
              Unpaid
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-8 slide-in">
            {/* Simplified Dashboard - 3 cards as per specification */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="metric-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted">Active Members</CardTitle>
                  <Users className="metric-icon" />
                </CardHeader>
                <CardContent>
                  <div className="metric-value">{dashboardStats.totalMembers}</div>
                  <p className="metric-label">Total members</p>
                </CardContent>
              </Card>
              
              <Card className="metric-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted">Unpaid Cycles</CardTitle>
                  <AlertTriangle className="metric-icon" />
                </CardHeader>
                <CardContent>
                  <div className="metric-value">{dashboardStats.unpaidCycles}</div>
                  <p className="metric-label">Need attention</p>
                </CardContent>
              </Card>
              
              <Card className="metric-card">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted">Monthly Revenue</CardTitle>
                  <DollarSign className="metric-icon" />
                </CardHeader>
                <CardContent>
                  <div className="metric-value">{formatCurrency(dashboardStats.monthlyRevenue)}</div>
                  <p className="metric-label">This month</p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button 
                className="btn-primary h-16 text-lg"
                onClick={() => setActiveTab("members")}
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Member
              </Button>
              <Button 
                className="btn-accent h-16 text-lg"
                onClick={() => setActiveTab("billing")}
              >
                <CreditCard className="w-5 h-5 mr-2" />
                Add Payment
              </Button>
            </div>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members" className="space-y-6 slide-in">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-weight-600">Members</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="btn-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Member
                  </Button>
                </DialogTrigger>
                <DialogContent className="modal-content sm:max-w-[425px]">
                  <DialogHeader className="modal-header">
                    <DialogTitle className="modal-title">Add New Member</DialogTitle>
                    <DialogDescription className="modal-description">
                      Create a new member account with a membership plan.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="modal-body">
                    <form onSubmit={handleCreateMember} className="space-y-4">
                      <div className="form-group">
                        <Label className="form-label">Name</Label>
                        <Input
                          className="form-input"
                          value={memberForm.name}
                          onChange={(e) => setMemberForm({...memberForm, name: e.target.value})}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="form-group">
                          <Label className="form-label">Phone</Label>
                          <Input
                            className="form-input"
                            value={memberForm.phone}
                            onChange={(e) => setMemberForm({...memberForm, phone: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <Label className="form-label">Email</Label>
                          <Input
                            className="form-input"
                            type="email"
                            value={memberForm.email}
                            onChange={(e) => setMemberForm({...memberForm, email: e.target.value})}
                            required
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="form-group">
                          <Label className="form-label">Join Date</Label>
                          <Input
                            className="form-input"
                            type="date"
                            value={memberForm.joinDate}
                            onChange={(e) => setMemberForm({...memberForm, joinDate: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <Label className="form-label">Membership Plan</Label>
                          <Select 
                            value={memberForm.planId} 
                            onValueChange={(value) => setMemberForm({...memberForm, planId: value})}
                            required
                          >
                            <SelectTrigger className="form-input">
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
                      <div className="form-group">
                        <Label className="form-label">Notes</Label>
                        <Textarea
                          className="form-textarea"
                          value={memberForm.notes}
                          onChange={(e) => setMemberForm({...memberForm, notes: e.target.value})}
                          placeholder="Any additional notes..."
                        />
                      </div>
                      <Button type="submit" className="btn-primary w-full" disabled={isLoading}>
                        {isLoading ? "Creating..." : "Create Member"}
                      </Button>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-4">
              {members.map((memberData) => {
                const member = memberData.member;
                const plan = memberData.plan;
                const currentCycle = memberData.currentCycle;
                return (
                  <div key={member.id} className="list-item">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="list-item-title">{member.name}</h3>
                        <div className="list-item-subtitle">
                          {member.email} • {member.phone}
                        </div>
                        <div className="list-item-meta">
                          Joined: {formatDate(member.joinDate)} • Plan: {plan?.name || 'Unknown'}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {currentCycle ? (
                          <div className="text-right">
                            <Badge className={`status-badge ${getStatusBadgeColor(currentCycle.status)}`}>
                              {currentCycle.status}
                            </Badge>
                            <div className="list-item-meta mt-1">
                              Due: {formatDate(currentCycle.dueDate)}
                            </div>
                          </div>
                        ) : (
                          <Badge className="status-badge status-paid">All Paid</Badge>
                        )}
                        <div className="flex gap-2">
                          <Button 
                            className="btn-secondary"
                            size="sm"
                            onClick={() => fetchMemberDetail(member.id)}
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Details
                          </Button>
                          <Button 
                            className="btn-secondary text-red-600 hover:text-red-700 hover:bg-red-50"
                            size="sm"
                            onClick={() => setDeletingMember(member)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* Membership Plans Tab */}
          <TabsContent value="plans" className="space-y-6 slide-in">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-weight-600">Membership Plans</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="btn-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Plan
                  </Button>
                </DialogTrigger>
                <DialogContent className="modal-content sm:max-w-[425px]">
                  <DialogHeader className="modal-header">
                    <DialogTitle className="modal-title">Create Membership Plan</DialogTitle>
                    <DialogDescription className="modal-description">
                      Define a new membership plan with pricing and billing interval.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="modal-body">
                    <form onSubmit={handleCreatePlan} className="space-y-4">
                      <div className="form-group">
                        <Label className="form-label">Plan Name</Label>
                        <Input
                          className="form-input"
                          value={planForm.name}
                          onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                          placeholder="e.g., Premium Membership"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <Label className="form-label">Description</Label>
                        <Textarea
                          className="form-textarea"
                          value={planForm.description}
                          onChange={(e) => setPlanForm({...planForm, description: e.target.value})}
                          placeholder="Plan features and benefits..."
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="form-group">
                          <Label className="form-label">Amount ($)</Label>
                          <Input
                            className="form-input"
                            type="number"
                            step="0.01"
                            min="0"
                            value={planForm.amount}
                            onChange={(e) => setPlanForm({...planForm, amount: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <Label className="form-label">Billing Interval</Label>
                          <Select 
                            value={planForm.intervalDays.toString()} 
                            onValueChange={(value) => setPlanForm({...planForm, intervalDays: parseInt(value)})}
                          >
                            <SelectTrigger className="form-input">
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
                      <Button type="submit" className="btn-primary w-full" disabled={isLoading}>
                        {isLoading ? "Creating..." : "Create Plan"}
                      </Button>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-4">
              {membershipPlans.map((plan) => (
                <div key={plan.id} className="list-item">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="list-item-title">{plan.name}</h3>
                      <p className="list-item-subtitle">{plan.description}</p>
                      <div className="text-lg font-semibold text-accent">
                        {formatCurrency(plan.amount)} / {formatInterval(plan.intervalDays)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        className="btn-secondary"
                        onClick={() => startEditingPlan(plan)}
                      >
                        Edit
                      </Button>
                      <Button 
                        className="btn-secondary text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setDeletingPlan(plan)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Edit Plan Modal */}
            {editingPlan && (
              <Dialog open={!!editingPlan} onOpenChange={() => cancelEditingPlan()}>
                <DialogContent className="modal-content sm:max-w-[425px]">
                  <DialogHeader className="modal-header">
                    <DialogTitle className="modal-title">Edit Membership Plan</DialogTitle>
                    <DialogDescription className="modal-description">
                      Update the membership plan details.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="modal-body">
                    <form onSubmit={handleUpdatePlan} className="space-y-4">
                      <div className="form-group">
                        <Label className="form-label">Plan Name</Label>
                        <Input
                          className="form-input"
                          value={planForm.name}
                          onChange={(e) => setPlanForm({...planForm, name: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <Label className="form-label">Description</Label>
                        <Textarea
                          className="form-textarea"
                          value={planForm.description}
                          onChange={(e) => setPlanForm({...planForm, description: e.target.value})}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="form-group">
                          <Label className="form-label">Amount ($)</Label>
                          <Input
                            className="form-input"
                            type="number"
                            step="0.01"
                            min="0"
                            value={planForm.amount}
                            onChange={(e) => setPlanForm({...planForm, amount: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <Label className="form-label">Billing Interval</Label>
                          <Select 
                            value={planForm.intervalDays.toString()} 
                            onValueChange={(value) => setPlanForm({...planForm, intervalDays: parseInt(value)})}
                          >
                            <SelectTrigger className="form-input">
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
                        <Button type="submit" className="btn-primary flex-1" disabled={isLoading}>
                          {isLoading ? "Updating..." : "Update Plan"}
                        </Button>
                        <Button 
                          type="button" 
                          className="btn-secondary"
                          onClick={cancelEditingPlan}
                          disabled={isLoading}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="space-y-6 slide-in">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-weight-600">Billing Cycles</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="btn-accent">
                    <Plus className="w-4 h-4 mr-2" />
                    Record Payment
                  </Button>
                </DialogTrigger>
                <DialogContent className="modal-content sm:max-w-[425px]">
                  <DialogHeader className="modal-header">
                    <DialogTitle className="modal-title">Record Payment</DialogTitle>
                    <DialogDescription className="modal-description">
                      Record a payment for a billing cycle.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="modal-body">
                    <form onSubmit={handleCreatePayment} className="space-y-4">
                      <div className="form-group">
                        <Label className="form-label">Billing Cycle</Label>
                        <Select 
                          value={paymentForm.billingCycleId} 
                          onValueChange={(value) => setPaymentForm({...paymentForm, billingCycleId: value})}
                          required
                        >
                          <SelectTrigger className="form-input">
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
                        <div className="form-group">
                          <Label className="form-label">Amount ($)</Label>
                          <Input
                            className="form-input"
                            type="number"
                            step="0.01"
                            min="0"
                            value={paymentForm.amount}
                            onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <Label className="form-label">Payment Method</Label>
                          <Select 
                            value={paymentForm.method} 
                            onValueChange={(value) => setPaymentForm({...paymentForm, method: value})}
                          >
                            <SelectTrigger className="form-input">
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
                      <div className="form-group">
                        <Label className="form-label">Payment Date</Label>
                        <Input
                          className="form-input"
                          type="date"
                          value={paymentForm.date}
                          onChange={(e) => setPaymentForm({...paymentForm, date: e.target.value})}
                          required
                        />
                      </div>
                      <Button type="submit" className="btn-accent w-full" disabled={isLoading}>
                        {isLoading ? "Recording..." : "Record Payment"}
                      </Button>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-4">
              {billingCycles.map((cycle) => (
                <div key={cycle.id} className="list-item">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="list-item-title">{getMemberName(cycle.memberId)}</h3>
                      <div className="list-item-subtitle">
                        {formatCurrency(cycle.amountDue)} • {formatDate(cycle.startDate)} to {formatDate(cycle.dueDate)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={`status-badge ${getStatusBadgeColor(cycle.status)}`}>
                        {cycle.status}
                      </Badge>
                      <Button
                        className="btn-secondary"
                        size="sm"
                        onClick={() => fetchBillingCycleDetail(cycle.id)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        View
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Unpaid Cycles Dashboard */}
          <TabsContent value="unpaid" className="space-y-6 slide-in">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-weight-600">Unpaid Billing Cycles</h2>
              <div className="text-right">
                <div className="text-2xl font-weight-600 text-accent">
                  {formatCurrency(unpaidCycles.reduce((sum, cycle) => sum + cycle.amountDue, 0))}
                </div>
                <div className="text-sm text-muted">Total Outstanding</div>
              </div>
            </div>

            <div className="space-y-4">
              {unpaidCycles.map((cycle) => (
                <div key={cycle.id} className="list-item">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="list-item-title">{getMemberName(cycle.memberId)}</h3>
                      <div className="list-item-subtitle">
                        Due: {formatDate(cycle.dueDate)} • {formatCurrency(cycle.amountDue)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={`status-badge ${getStatusBadgeColor(cycle.status)}`}>
                        {cycle.status}
                      </Badge>
                      <Button
                        className="btn-secondary"
                        size="sm"
                        onClick={() => fetchBillingCycleDetail(cycle.id)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        View
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {unpaidCycles.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🎉</div>
                  <div className="text-xl font-weight-600 mb-2">All caught up!</div>
                  <div className="text-muted">No unpaid billing cycles at the moment.</div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Member Detail Modal */}
        {selectedMember && (
          <Dialog open={!!selectedMember} onOpenChange={() => setSelectedMember(null)}>
            <DialogContent className="modal-content sm:max-w-[600px]">
              <DialogHeader className="modal-header">
                <DialogTitle className="modal-title">{selectedMember.member.name} - Member Details</DialogTitle>
                <DialogDescription className="modal-description">
                  Complete member information and billing history
                </DialogDescription>
              </DialogHeader>
              <div className="modal-body space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <Label className="form-label">Contact Information</Label>
                    <div className="text-sm space-y-1 mt-2">
                      <div>{selectedMember.member.email}</div>
                      <div>{selectedMember.member.phone}</div>
                    </div>
                  </div>
                  <div>
                    <Label className="form-label">Membership Plan</Label>
                    <div className="text-sm mt-2">
                      <div className="font-weight-600">{selectedMember.plan.name}</div>
                      <div className="text-accent">{formatCurrency(selectedMember.plan.amount)} / {formatInterval(selectedMember.plan.intervalDays)}</div>
                    </div>
                  </div>
                </div>
                
                {selectedMember.currentCycle && (
                  <div>
                    <Label className="form-label">Current Billing Cycle</Label>
                    <div className="mt-2 p-4 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <div>Due: {formatDate(selectedMember.currentCycle.dueDate)}</div>
                          <div>Amount: {formatCurrency(selectedMember.currentCycle.amountDue)}</div>
                        </div>
                        <Badge className={`status-badge ${getStatusBadgeColor(selectedMember.currentCycle.status)}`}>
                          {selectedMember.currentCycle.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                )}
                
                <div>
                  <Label className="form-label">Billing History</Label>
                  <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                    {selectedMember.billingHistory.map((cycle) => (
                      <div key={cycle.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-sm">
                          <div>{formatDate(cycle.startDate)} - {formatDate(cycle.dueDate)}</div>
                          <div className="font-weight-600">{formatCurrency(cycle.amountDue)}</div>
                        </div>
                        <Badge className={`status-badge ${getStatusBadgeColor(cycle.status)}`}>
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

        {/* Billing Cycle Detail Modal */}
        {selectedBillingCycle && (
          <Dialog open={!!selectedBillingCycle} onOpenChange={() => setSelectedBillingCycle(null)}>
            <DialogContent className="modal-content sm:max-w-[600px]">
              <DialogHeader className="modal-header">
                <DialogTitle className="modal-title">Billing Cycle Details</DialogTitle>
                <DialogDescription className="modal-description">
                  Complete billing cycle information and payment history
                </DialogDescription>
              </DialogHeader>
              <div className="modal-body space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <Label className="form-label">Member</Label>
                    <div className="text-sm mt-1 font-weight-600">
                      {selectedBillingCycle.member?.name || 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <Label className="form-label">Status</Label>
                    <div className="mt-1">
                      <Badge className={`status-badge ${getStatusBadgeColor(selectedBillingCycle.cycle.status)}`}>
                        {selectedBillingCycle.cycle.status}
                      </Badge>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="form-label">Start Date</Label>
                    <div className="text-sm mt-1">{formatDate(selectedBillingCycle.cycle.startDate)}</div>
                  </div>
                  <div>
                    <Label className="form-label">Due Date</Label>
                    <div className="text-sm mt-1">{formatDate(selectedBillingCycle.cycle.dueDate)}</div>
                  </div>
                  <div>
                    <Label className="form-label">Amount Due</Label>
                    <div className="text-sm mt-1 font-weight-600">{formatCurrency(selectedBillingCycle.cycle.amountDue)}</div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <Label className="form-label">Payments ({selectedBillingCycle.payments.length})</Label>
                    <div className="text-sm">
                      Total Paid: <span className="font-weight-600 text-accent">{formatCurrency(selectedBillingCycle.totalPaid)}</span>
                    </div>
                  </div>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {selectedBillingCycle.payments.map((payment) => (
                      <div key={payment.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-sm">
                          <div className="font-weight-600">{formatCurrency(payment.amount)}</div>
                          <div className="text-muted">{formatDate(payment.date)}</div>
                        </div>
                        <div className="text-sm text-muted">
                          {payment.method}
                        </div>
                      </div>
                    ))}
                    {selectedBillingCycle.payments.length === 0 && (
                      <div className="text-center py-8 text-muted text-sm">
                        No payments recorded yet
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="pt-4 border-t">
                  <Button 
                    className="btn-accent w-full"
                    onClick={() => {
                      setPaymentForm({
                        ...paymentForm,
                        billingCycleId: selectedBillingCycle.cycle.id
                      });
                      setActiveTab("billing");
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

        {/* Delete Member Confirmation Modal */}
        {deletingMember && (
          <Dialog open={!!deletingMember} onOpenChange={() => setDeletingMember(null)}>
            <DialogContent className="modal-content sm:max-w-[425px]">
              <DialogHeader className="modal-header">
                <DialogTitle className="modal-title text-red-600">Delete Member</DialogTitle>
                <DialogDescription className="modal-description">
                  Are you sure you want to delete <strong>{deletingMember.name}</strong>? This action cannot be undone and will remove all billing history and payments.
                </DialogDescription>
              </DialogHeader>
              <div className="modal-body">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <AlertTriangle className="h-5 w-5 text-red-400" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">Warning</h3>
                      <div className="mt-1 text-sm text-red-700">
                        This will permanently delete:
                        <ul className="list-disc list-inside mt-1">
                          <li>Member profile and contact information</li>
                          <li>All billing cycles and payment history</li>
                          <li>Any outstanding payment records</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button 
                    className="btn-secondary flex-1"
                    onClick={() => setDeletingMember(null)}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                  <Button 
                    className="bg-red-600 hover:bg-red-700 text-white flex-1"
                    onClick={handleDeleteMember}
                    disabled={isLoading}
                  >
                    {isLoading ? "Deleting..." : "Delete Member"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Delete Plan Confirmation Modal */}
        {deletingPlan && (
          <Dialog open={!!deletingPlan} onOpenChange={() => setDeletingPlan(null)}>
            <DialogContent className="modal-content sm:max-w-[425px]">
              <DialogHeader className="modal-header">
                <DialogTitle className="modal-title text-red-600">Delete Membership Plan</DialogTitle>
                <DialogDescription className="modal-description">
                  Are you sure you want to delete the <strong>{deletingPlan.name}</strong> plan? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <div className="modal-body">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <AlertTriangle className="h-5 w-5 text-red-400" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">Warning</h3>
                      <div className="mt-1 text-sm text-red-700">
                        This plan cannot be deleted if any members are currently using it. Make sure to reassign all members to different plans first.
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button 
                    className="btn-secondary flex-1"
                    onClick={() => setDeletingPlan(null)}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                  <Button 
                    className="bg-red-600 hover:bg-red-700 text-white flex-1"
                    onClick={handleDeletePlan}
                    disabled={isLoading}
                  >
                    {isLoading ? "Deleting..." : "Delete Plan"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </main>
    </div>
  );
}

export default App;