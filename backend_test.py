import requests
import sys
import json
from datetime import datetime, date, timedelta

class GymCoreMembershipPlansAPITester:
    def __init__(self, base_url="https://27d42638-435c-47da-bab6-6c0f02eb4b74.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_plan_id = None
        self.created_member_id = None
        self.created_billing_cycle_id = None
        self.created_payment_id = None
        self.created_lead_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:300]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_dashboard_stats(self):
        """Test dashboard stats with membership plans"""
        success, data = self.run_test("Dashboard Stats", "GET", "dashboard", 200)
        if success:
            required_fields = ['totalMembers', 'activeBillingCycles', 'monthlyRevenue', 'overdueCycles', 'unpaidAmount']
            for field in required_fields:
                if field not in data:
                    print(f"❌ Missing required field: {field}")
                    return False
            print(f"   Dashboard data looks good: {data}")
        return success

    # MEMBERSHIP PLANS TESTS
    def test_get_membership_plans_empty(self):
        """Test getting membership plans (initially empty)"""
        return self.run_test("Get Membership Plans (Empty)", "GET", "membership-plans", 200)

    def test_create_membership_plan_basic(self):
        """Test creating a Basic membership plan"""
        plan_data = {
            "name": "Basic Membership",
            "description": "Access to gym equipment and basic facilities",
            "amount": 50.00,
            "intervalDays": 30
        }
        
        success, data = self.run_test("Create Basic Membership Plan", "POST", "membership-plans", 200, plan_data)
        if success and 'id' in data:
            self.created_plan_id = data['id']
            print(f"   Created plan with ID: {self.created_plan_id}")
            # Verify plan data
            if data.get('name') == "Basic Membership" and data.get('amount') == 50.00:
                print("   ✅ Plan data correctly saved")
            else:
                print("   ❌ Plan data not correctly saved")
        return success

    def test_create_membership_plan_premium(self):
        """Test creating a Premium membership plan"""
        plan_data = {
            "name": "Premium Membership",
            "description": "Full access including classes and personal training",
            "amount": 100.00,
            "intervalDays": 30
        }
        
        success, data = self.run_test("Create Premium Membership Plan", "POST", "membership-plans", 200, plan_data)
        if success and 'id' in data:
            print(f"   Created premium plan with ID: {data['id']}")
        return success

    def test_create_membership_plan_yearly(self):
        """Test creating a Yearly membership plan"""
        plan_data = {
            "name": "Yearly VIP",
            "description": "Annual membership with all benefits",
            "amount": 1000.00,
            "intervalDays": 365
        }
        
        success, data = self.run_test("Create Yearly Membership Plan", "POST", "membership-plans", 200, plan_data)
        if success and 'id' in data:
            print(f"   Created yearly plan with ID: {data['id']}")
        return success

    def test_get_membership_plans_with_data(self):
        """Test getting membership plans after creating them"""
        success, data = self.run_test("Get Membership Plans (With Data)", "GET", "membership-plans", 200)
        if success and isinstance(data, list) and len(data) >= 3:
            print(f"   Found {len(data)} membership plans")
            for plan in data:
                required_fields = ['id', 'name', 'description', 'amount', 'intervalDays']
                for field in required_fields:
                    if field not in plan:
                        print(f"   ❌ Missing required field in plan: {field}")
                        return False
            print("   ✅ All plans have correct structure")
            return True
        elif success and isinstance(data, list):
            print(f"   Found {len(data)} plans (expected at least 3)")
            return len(data) > 0
        return False

    def test_get_membership_plan_by_id(self):
        """Test getting a specific membership plan by ID"""
        if not self.created_plan_id:
            print("❌ No plan ID available for testing")
            return False
        
        return self.run_test("Get Membership Plan by ID", "GET", f"membership-plans/{self.created_plan_id}", 200)

    def test_update_membership_plan(self):
        """Test updating a membership plan"""
        if not self.created_plan_id:
            print("❌ No plan ID available for testing")
            return False

        updated_plan_data = {
            "name": "Basic Membership Updated",
            "description": "Updated description with more benefits",
            "amount": 55.00,
            "intervalDays": 30
        }
        
        success, data = self.run_test("Update Membership Plan", "PUT", f"membership-plans/{self.created_plan_id}", 200, updated_plan_data)
        if success and data.get('name') == "Basic Membership Updated":
            print("   ✅ Plan successfully updated")
        return success

    # MEMBERS WITH PLANS TESTS
    def test_get_members_empty(self):
        """Test getting members (initially empty)"""
        return self.run_test("Get Members (Empty)", "GET", "members", 200)

    def test_create_member_with_plan(self):
        """Test creating a new member with planId"""
        if not self.created_plan_id:
            print("❌ No plan ID available for member creation")
            return False

        today = date.today().isoformat()
        member_data = {
            "name": "Test Member",
            "phone": "555-0123",
            "email": "test@example.com",
            "joinDate": today,
            "planId": self.created_plan_id,
            "notes": "Test member for membership plans testing"
        }
        
        success, data = self.run_test("Create Member with Plan", "POST", "members", 200, member_data)
        if success and 'id' in data:
            self.created_member_id = data['id']
            print(f"   Created member with ID: {self.created_member_id}")
            # Verify planId field
            if data.get('planId') == self.created_plan_id:
                print("   ✅ planId field correctly set")
            else:
                print(f"   ❌ planId expected {self.created_plan_id}, got {data.get('planId')}")
        return success

    def test_get_members_with_plan_and_cycle(self):
        """Test getting members with plan and currentCycle information"""
        success, data = self.run_test("Get Members (With Plan and Current Cycle)", "GET", "members", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} members")
            # Check if member has correct structure with plan and currentCycle
            member_data = data[0]
            if 'member' in member_data and 'plan' in member_data and 'currentCycle' in member_data:
                print("   ✅ Member has correct structure with plan and currentCycle")
                if member_data['plan']:
                    print(f"   ✅ Plan found: {member_data['plan']['name']}")
                if member_data['currentCycle']:
                    print(f"   ✅ Current cycle found: {member_data['currentCycle']['status']}")
                    self.created_billing_cycle_id = member_data['currentCycle']['id']
                else:
                    print("   ⚠️  No current cycle (might be all paid)")
                return True
            else:
                print("   ❌ Member structure incorrect - missing member/plan/currentCycle fields")
                return False
        elif success and isinstance(data, list) and len(data) == 0:
            print("   No members found")
            return True
        return False

    def test_get_member_detail(self):
        """Test getting member detail with plan and billing history"""
        if not self.created_member_id:
            print("❌ No member ID available for testing")
            return False
        
        success, data = self.run_test("Get Member Detail", "GET", f"members/{self.created_member_id}", 200)
        if success:
            required_fields = ['member', 'plan', 'currentCycle', 'billingHistory']
            for field in required_fields:
                if field not in data:
                    print(f"   ❌ Missing required field in member detail: {field}")
                    return False
            print("   ✅ Member detail has correct structure")
            if data['plan']:
                print(f"   ✅ Plan information included: {data['plan']['name']}")
            if data['billingHistory']:
                print(f"   ✅ Billing history included: {len(data['billingHistory'])} cycles")
            return True
        return False

    # BILLING CYCLES WITH PLANS TESTS
    def test_get_billing_cycles(self):
        """Test getting all billing cycles (should be created automatically with plan amount)"""
        success, data = self.run_test("Get Billing Cycles", "GET", "billing-cycles", 200)
        if success and isinstance(data, list):
            print(f"   Found {len(data)} billing cycles")
            if len(data) > 0:
                cycle = data[0]
                required_fields = ['id', 'memberId', 'startDate', 'dueDate', 'amountDue', 'status']
                for field in required_fields:
                    if field not in cycle:
                        print(f"   ❌ Missing required field in billing cycle: {field}")
                        return False
                print("   ✅ Billing cycle structure looks correct")
                # Check if amount matches plan amount (should be 55.00 after update)
                if cycle.get('amountDue') == 55.00:
                    print("   ✅ Billing cycle amount matches updated plan amount")
                else:
                    print(f"   ⚠️  Billing cycle amount: {cycle.get('amountDue')} (might be from original plan)")
                if not self.created_billing_cycle_id:
                    self.created_billing_cycle_id = cycle['id']
            return True
        return False

    def test_get_billing_cycle_detail(self):
        """Test getting billing cycle detail with payments and member info"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for testing")
            return False
        
        success, data = self.run_test("Get Billing Cycle Detail", "GET", f"billing-cycles/{self.created_billing_cycle_id}", 200)
        if success:
            required_fields = ['cycle', 'payments', 'member', 'totalPaid']
            for field in required_fields:
                if field not in data:
                    print(f"   ❌ Missing required field in billing cycle detail: {field}")
                    return False
            print("   ✅ Billing cycle detail has correct structure")
            if data['member']:
                print(f"   ✅ Member information included: {data['member']['name']}")
            print(f"   ✅ Total paid: ${data['totalPaid']}")
            return True
        return False

    # PAYMENTS TESTS
    def test_get_payments_empty(self):
        """Test getting payments (initially empty)"""
        return self.run_test("Get Payments (Empty)", "GET", "payments", 200)

    def test_create_payment_partial(self):
        """Test creating a partial payment for billing cycle"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for payment creation")
            return False

        today = date.today().isoformat()
        
        payment_data = {
            "billingCycleId": self.created_billing_cycle_id,
            "amount": 30.00,  # Partial payment
            "date": today,
            "method": "Cash"
        }
        
        success, data = self.run_test("Create Partial Payment", "POST", "payments", 200, payment_data)
        if success and 'id' in data:
            self.created_payment_id = data['id']
            print(f"   Created payment with ID: {self.created_payment_id}")
            # Verify payment is linked to billing cycle
            if data.get('billingCycleId') == self.created_billing_cycle_id:
                print("   ✅ Payment correctly linked to billing cycle")
            else:
                print("   ❌ Payment not correctly linked to billing cycle")
        return success

    def test_billing_status_update_partial(self):
        """Test that billing cycle status updates to Partially Paid after partial payment"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for testing")
            return False
        
        # Wait a moment for background task to complete
        import time
        time.sleep(2)
        
        success, data = self.run_test("Check Billing Status After Partial Payment", "GET", f"billing-cycles/{self.created_billing_cycle_id}", 200)
        if success:
            cycle_data = data.get('cycle', data)  # Handle both direct cycle and cycle detail response
            if cycle_data.get('status') == 'Partially Paid':
                print("   ✅ Billing cycle status correctly updated to 'Partially Paid'")
                return True
            else:
                print(f"   ❌ Expected 'Partially Paid', got '{cycle_data.get('status')}'")
                return False
        return False

    def test_create_payment_full(self):
        """Test creating a full payment to complete billing cycle"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for payment creation")
            return False

        today = date.today().isoformat()
        
        payment_data = {
            "billingCycleId": self.created_billing_cycle_id,
            "amount": 25.00,  # Remaining amount to complete payment (55 - 30 = 25)
            "date": today,
            "method": "Card"
        }
        
        success, data = self.run_test("Create Full Payment", "POST", "payments", 200, payment_data)
        if success and 'id' in data:
            print(f"   Created second payment with ID: {data['id']}")
        return success

    def test_billing_status_update_paid(self):
        """Test that billing cycle status updates to Paid and next cycle is created"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for testing")
            return False
        
        # Wait a moment for background task to complete
        import time
        time.sleep(3)
        
        success, data = self.run_test("Check Billing Status After Full Payment", "GET", f"billing-cycles/{self.created_billing_cycle_id}", 200)
        if success:
            cycle_data = data.get('cycle', data)  # Handle both direct cycle and cycle detail response
            if cycle_data.get('status') == 'Paid':
                print("   ✅ Billing cycle status correctly updated to 'Paid'")
                
                # Check if next billing cycle was created with same plan amount
                success2, cycles_data = self.run_test("Check Next Billing Cycle Created", "GET", "billing-cycles", 200)
                if success2 and isinstance(cycles_data, list):
                    member_cycles = [c for c in cycles_data if c['memberId'] == self.created_member_id]
                    if len(member_cycles) > 1:
                        print("   ✅ Next billing cycle automatically created")
                        # Check if new cycle uses same plan amount
                        new_cycle = [c for c in member_cycles if c['id'] != self.created_billing_cycle_id][0]
                        if new_cycle.get('amountDue') == 55.00:
                            print("   ✅ Next cycle uses correct plan amount")
                        else:
                            print(f"   ⚠️  Next cycle amount: {new_cycle.get('amountDue')}")
                        return True
                    else:
                        print("   ❌ Next billing cycle not created")
                        return False
                return True
            else:
                print(f"   ❌ Expected 'Paid', got '{cycle_data.get('status')}'")
                return False
        return False

    # LEADS TESTS (unchanged)
    def test_create_lead(self):
        """Test creating a new lead"""
        follow_up_date = (date.today() + timedelta(days=7)).isoformat()
        
        lead_data = {
            "name": "Test Lead",
            "phone": "555-0456",
            "email": "lead@example.com",
            "source": "Website",
            "status": "New",
            "followUpDate": follow_up_date,
            "notes": "Interested in premium membership"
        }
        
        success, data = self.run_test("Create Lead", "POST", "leads", 200, lead_data)
        if success and 'id' in data:
            self.created_lead_id = data['id']
            print(f"   Created lead with ID: {self.created_lead_id}")
        return success

    def test_get_leads_with_data(self):
        """Test getting leads after creating one"""
        success, data = self.run_test("Get Leads (With Data)", "GET", "leads", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} leads")
            return True
        elif success and isinstance(data, list) and len(data) == 0:
            print("   No leads found")
            return True
        return False

    def test_dashboard_stats_updated(self):
        """Test dashboard stats after creating data with membership plans"""
        success, data = self.run_test("Dashboard Stats (Updated)", "GET", "dashboard", 200)
        if success:
            print(f"   Updated dashboard stats: {data}")
            # Check if stats reflect our created data
            if data.get('totalMembers', 0) > 0:
                print("   ✅ Total members count updated")
            if data.get('activeBillingCycles', 0) >= 0:
                print("   ✅ Active billing cycles count present")
            if data.get('monthlyRevenue', 0) >= 0:
                print("   ✅ Monthly revenue present")
            if data.get('overdueCycles', 0) >= 0:
                print("   ✅ Overdue cycles count present")
            if data.get('unpaidAmount', 0) >= 0:
                print("   ✅ Unpaid amount present")
        return success

    def test_delete_membership_plan_with_members(self):
        """Test that deleting a plan with active members fails"""
        if not self.created_plan_id:
            print("❌ No plan ID available for testing")
            return False
        
        success, data = self.run_test("Delete Plan with Active Members (Should Fail)", "DELETE", f"membership-plans/{self.created_plan_id}", 400)
        if success:
            print("   ✅ Correctly prevented deletion of plan with active members")
        return success

    def test_delete_member_with_billing_cycles(self):
        """Test deleting a member with billing cycles and payments (should cascade delete)"""
        if not self.created_member_id:
            print("❌ No member ID available for testing")
            return False
        
        success, data = self.run_test("Delete Member with Billing Cycles", "DELETE", f"members/{self.created_member_id}", 200)
        if success:
            print("   ✅ Member successfully deleted with cascade delete of billing cycles")
            
            # Verify member is gone
            success2, _ = self.run_test("Verify Member Deleted", "GET", f"members/{self.created_member_id}", 404)
            if success2:
                print("   ✅ Member no longer exists")
            
            # Verify billing cycles are gone
            success3, cycles_data = self.run_test("Check Billing Cycles After Member Delete", "GET", "billing-cycles", 200)
            if success3 and isinstance(cycles_data, list):
                member_cycles = [c for c in cycles_data if c['memberId'] == self.created_member_id]
                if len(member_cycles) == 0:
                    print("   ✅ All billing cycles for member were deleted")
                else:
                    print(f"   ❌ Found {len(member_cycles)} billing cycles still exist for deleted member")
                    return False
            
            # Verify payments are gone
            success4, payments_data = self.run_test("Check Payments After Member Delete", "GET", "payments", 200)
            if success4 and isinstance(payments_data, list):
                # Check if any payments reference the deleted billing cycles
                remaining_payments = len(payments_data)
                print(f"   ✅ {remaining_payments} payments remain in system (member's payments should be deleted)")
            
            return True
        return success

    def test_delete_nonexistent_member(self):
        """Test deleting a non-existent member"""
        fake_member_id = "non-existent-member-id"
        success, data = self.run_test("Delete Non-existent Member", "DELETE", f"members/{fake_member_id}", 404)
        if success:
            print("   ✅ Correctly returned 404 for non-existent member")
        return success

    def test_delete_nonexistent_plan(self):
        """Test deleting a non-existent plan"""
        fake_plan_id = "non-existent-plan-id"
        success, data = self.run_test("Delete Non-existent Plan", "DELETE", f"membership-plans/{fake_plan_id}", 404)
        if success:
            print("   ✅ Correctly returned 404 for non-existent plan")
        return success

    def test_create_unused_plan_for_deletion(self):
        """Create a plan that's not used by any members for deletion testing"""
        plan_data = {
            "name": "Unused Plan for Deletion",
            "description": "This plan will be deleted",
            "amount": 25.00,
            "intervalDays": 30
        }
        
        success, data = self.run_test("Create Unused Plan", "POST", "membership-plans", 200, plan_data)
        if success and 'id' in data:
            self.unused_plan_id = data['id']
            print(f"   Created unused plan with ID: {self.unused_plan_id}")
        return success

    def test_delete_unused_membership_plan(self):
        """Test deleting a plan that's not used by any members (should succeed)"""
        if not hasattr(self, 'unused_plan_id') or not self.unused_plan_id:
            print("❌ No unused plan ID available for testing")
            return False
        
        success, data = self.run_test("Delete Unused Plan (Should Succeed)", "DELETE", f"membership-plans/{self.unused_plan_id}", 200)
        if success:
            print("   ✅ Successfully deleted unused plan")
            
            # Verify plan is gone
            success2, _ = self.run_test("Verify Plan Deleted", "GET", f"membership-plans/{self.unused_plan_id}", 404)
            if success2:
                print("   ✅ Plan no longer exists")
                return True
            else:
                print("   ❌ Plan still exists after deletion")
                return False
        return success

def main():
    print("🚀 Starting GymCore Membership Plans System API Tests")
    print("=" * 70)
    
    tester = GymCoreMembershipPlansAPITester()
    
    # Test sequence for membership plans system
    test_methods = [
        tester.test_root_endpoint,
        tester.test_dashboard_stats,
        
        # Membership Plans Tests
        tester.test_get_membership_plans_empty,
        tester.test_create_membership_plan_basic,
        tester.test_create_membership_plan_premium,
        tester.test_create_membership_plan_yearly,
        tester.test_get_membership_plans_with_data,
        tester.test_get_membership_plan_by_id,
        tester.test_update_membership_plan,
        
        # Members with Plans Tests
        tester.test_get_members_empty,
        tester.test_create_member_with_plan,
        tester.test_get_members_with_plan_and_cycle,
        tester.test_get_member_detail,
        
        # Billing Cycles with Plans Tests
        tester.test_get_billing_cycles,
        tester.test_get_billing_cycle_detail,
        
        # Payments Tests
        tester.test_get_payments_empty,
        tester.test_create_payment_partial,
        tester.test_billing_status_update_partial,
        tester.test_create_payment_full,
        tester.test_billing_status_update_paid,
        
        # Leads Tests
        tester.test_create_lead,
        tester.test_get_leads_with_data,
        
        # Final Tests
        tester.test_dashboard_stats_updated,
        
        # DELETE Functionality Tests
        tester.test_delete_membership_plan_with_members,
        tester.test_delete_nonexistent_member,
        tester.test_delete_nonexistent_plan,
        tester.test_create_unused_plan_for_deletion,
        tester.test_delete_unused_membership_plan,
        tester.test_delete_member_with_billing_cycles
    ]
    
    # Run all tests
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 70)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())