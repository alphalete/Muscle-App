import requests
import sys
import json
from datetime import datetime, date, timedelta

class GymCoreBillingAPITester:
    def __init__(self, base_url="https://27d42638-435c-47da-bab6-6c0f02eb4b74.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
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
        """Test new billing-focused dashboard stats"""
        success, data = self.run_test("Dashboard Stats", "GET", "dashboard", 200)
        if success:
            required_fields = ['totalMembers', 'activeBillingCycles', 'monthlyRevenue', 'overdueCycles', 'unpaidAmount']
            for field in required_fields:
                if field not in data:
                    print(f"❌ Missing required field: {field}")
                    return False
            print(f"   Dashboard data looks good: {data}")
        return success

    def test_get_members_empty(self):
        """Test getting members (initially empty)"""
        return self.run_test("Get Members (Empty)", "GET", "members", 200)

    def test_create_member(self):
        """Test creating a new member with billingIntervalDays"""
        today = date.today().isoformat()
        member_data = {
            "name": "Test Member",
            "phone": "555-0123",
            "email": "test@example.com",
            "joinDate": today,
            "billingIntervalDays": 30,
            "notes": "Test member for billing cycle testing"
        }
        
        success, data = self.run_test("Create Member", "POST", "members", 200, member_data)
        if success and 'id' in data:
            self.created_member_id = data['id']
            print(f"   Created member with ID: {self.created_member_id}")
            # Verify billingIntervalDays field
            if data.get('billingIntervalDays') == 30:
                print("   ✅ billingIntervalDays field correctly set")
            else:
                print(f"   ❌ billingIntervalDays expected 30, got {data.get('billingIntervalDays')}")
        return success

    def test_get_members_with_current_cycle(self):
        """Test getting members with currentCycle information"""
        success, data = self.run_test("Get Members (With Current Cycle)", "GET", "members", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} members")
            # Check if member has currentCycle structure
            member_data = data[0]
            if 'member' in member_data and 'currentCycle' in member_data:
                print("   ✅ Member has correct structure with currentCycle")
                if member_data['currentCycle']:
                    print(f"   ✅ Current cycle found: {member_data['currentCycle']['status']}")
                    self.created_billing_cycle_id = member_data['currentCycle']['id']
                else:
                    print("   ⚠️  No current cycle (might be all paid)")
                return True
            else:
                print("   ❌ Member structure incorrect - missing member/currentCycle fields")
                return False
        elif success and isinstance(data, list) and len(data) == 0:
            print("   No members found")
            return True
        return False

    def test_get_member_by_id(self):
        """Test getting a specific member by ID"""
        if not self.created_member_id:
            print("❌ No member ID available for testing")
            return False
        
        return self.run_test("Get Member by ID", "GET", f"members/{self.created_member_id}", 200)

    def test_get_billing_cycles(self):
        """Test getting all billing cycles"""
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
                if not self.created_billing_cycle_id:
                    self.created_billing_cycle_id = cycle['id']
            return True
        return False

    def test_get_unpaid_billing_cycles(self):
        """Test getting unpaid billing cycles"""
        success, data = self.run_test("Get Unpaid Billing Cycles", "GET", "billing-cycles/unpaid", 200)
        if success and isinstance(data, list):
            print(f"   Found {len(data)} unpaid billing cycles")
            for cycle in data:
                if cycle['status'] in ['Unpaid', 'Partially Paid', 'Overdue']:
                    print(f"   ✅ Cycle {cycle['id']} has correct unpaid status: {cycle['status']}")
                else:
                    print(f"   ❌ Cycle {cycle['id']} has incorrect status for unpaid list: {cycle['status']}")
                    return False
            return True
        return False

    def test_get_billing_cycle_by_id(self):
        """Test getting a specific billing cycle by ID"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for testing")
            return False
        
        return self.run_test("Get Billing Cycle by ID", "GET", f"billing-cycles/{self.created_billing_cycle_id}", 200)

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
            "amount": 150.00,  # Partial payment (less than 300)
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
            if data.get('status') == 'Partially Paid':
                print("   ✅ Billing cycle status correctly updated to 'Partially Paid'")
                return True
            else:
                print(f"   ❌ Expected 'Partially Paid', got '{data.get('status')}'")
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
            "amount": 150.00,  # Remaining amount to complete payment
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
        time.sleep(2)
        
        success, data = self.run_test("Check Billing Status After Full Payment", "GET", f"billing-cycles/{self.created_billing_cycle_id}", 200)
        if success:
            if data.get('status') == 'Paid':
                print("   ✅ Billing cycle status correctly updated to 'Paid'")
                
                # Check if next billing cycle was created
                success2, cycles_data = self.run_test("Check Next Billing Cycle Created", "GET", "billing-cycles", 200)
                if success2 and isinstance(cycles_data, list):
                    member_cycles = [c for c in cycles_data if c['memberId'] == self.created_member_id]
                    if len(member_cycles) > 1:
                        print("   ✅ Next billing cycle automatically created")
                        return True
                    else:
                        print("   ❌ Next billing cycle not created")
                        return False
                return True
            else:
                print(f"   ❌ Expected 'Paid', got '{data.get('status')}'")
                return False
        return False

    def test_get_payments_with_data(self):
        """Test getting payments after creating them"""
        success, data = self.run_test("Get Payments (With Data)", "GET", "payments", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} payments")
            # Verify payments are linked to billing cycles
            for payment in data:
                if 'billingCycleId' in payment:
                    print(f"   ✅ Payment {payment['id']} linked to billing cycle {payment['billingCycleId']}")
                else:
                    print(f"   ❌ Payment {payment['id']} not linked to billing cycle")
                    return False
            return True
        elif success and isinstance(data, list) and len(data) == 0:
            print("   No payments found")
            return True
        return False

    def test_get_cycle_payments(self):
        """Test getting payments for a specific billing cycle"""
        if not self.created_billing_cycle_id:
            print("❌ No billing cycle ID available for testing")
            return False
        
        return self.run_test("Get Cycle Payments", "GET", f"billing-cycles/{self.created_billing_cycle_id}/payments", 200)

    def test_get_leads_empty(self):
        """Test getting leads (initially empty)"""
        return self.run_test("Get Leads (Empty)", "GET", "leads", 200)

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
        """Test dashboard stats after creating data"""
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

    def test_mark_overdue_cycles(self):
        """Test the maintenance endpoint for marking overdue cycles"""
        return self.run_test("Mark Overdue Cycles", "POST", "maintenance/mark-overdue", 200)

def main():
    print("🚀 Starting GymCore Billing System API Tests")
    print("=" * 60)
    
    tester = GymCoreBillingAPITester()
    
    # Test sequence for billing cycle system
    test_methods = [
        tester.test_root_endpoint,
        tester.test_dashboard_stats,
        tester.test_get_members_empty,
        tester.test_create_member,
        tester.test_get_members_with_current_cycle,
        tester.test_get_member_by_id,
        tester.test_get_billing_cycles,
        tester.test_get_unpaid_billing_cycles,
        tester.test_get_billing_cycle_by_id,
        tester.test_get_payments_empty,
        tester.test_create_payment_partial,
        tester.test_billing_status_update_partial,
        tester.test_create_payment_full,
        tester.test_billing_status_update_paid,
        tester.test_get_payments_with_data,
        tester.test_get_cycle_payments,
        tester.test_get_leads_empty,
        tester.test_create_lead,
        tester.test_get_leads_with_data,
        tester.test_dashboard_stats_updated,
        tester.test_mark_overdue_cycles
    ]
    
    # Run all tests
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())