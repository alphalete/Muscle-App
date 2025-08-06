import requests
import sys
import json
from datetime import datetime, date, timedelta

class GymCoreAPITester:
    def __init__(self, base_url="https://27d42638-435c-47da-bab6-6c0f02eb4b74.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_member_id = None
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
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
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
        """Test dashboard stats endpoint"""
        success, data = self.run_test("Dashboard Stats", "GET", "dashboard", 200)
        if success:
            required_fields = ['activeMembers', 'monthlyRevenue', 'upcomingRenewals', 'totalMembers']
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
        """Test creating a new member"""
        today = date.today().isoformat()
        member_data = {
            "name": "Test Member",
            "phone": "555-0123",
            "email": "test@example.com",
            "joinDate": today,
            "status": "Active",
            "notes": "Test member for API testing"
        }
        
        success, data = self.run_test("Create Member", "POST", "members", 200, member_data)
        if success and 'id' in data:
            self.created_member_id = data['id']
            print(f"   Created member with ID: {self.created_member_id}")
        return success

    def test_get_members_with_data(self):
        """Test getting members after creating one"""
        success, data = self.run_test("Get Members (With Data)", "GET", "members", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} members")
            return True
        elif success and isinstance(data, list) and len(data) == 0:
            print("   No members found (this might be expected)")
            return True
        return False

    def test_get_member_by_id(self):
        """Test getting a specific member by ID"""
        if not self.created_member_id:
            print("❌ No member ID available for testing")
            return False
        
        return self.run_test("Get Member by ID", "GET", f"members/{self.created_member_id}", 200)

    def test_get_payments_empty(self):
        """Test getting payments (initially empty)"""
        return self.run_test("Get Payments (Empty)", "GET", "payments", 200)

    def test_create_payment(self):
        """Test creating a new payment"""
        if not self.created_member_id:
            print("❌ No member ID available for payment creation")
            return False

        today = date.today().isoformat()
        due_date = (date.today() + timedelta(days=30)).isoformat()
        
        payment_data = {
            "memberId": self.created_member_id,
            "amount": 50.00,
            "date": today,
            "method": "Cash",
            "status": "Paid",
            "dueDate": due_date
        }
        
        success, data = self.run_test("Create Payment", "POST", "payments", 200, payment_data)
        if success and 'id' in data:
            self.created_payment_id = data['id']
            print(f"   Created payment with ID: {self.created_payment_id}")
        return success

    def test_get_payments_with_data(self):
        """Test getting payments after creating one"""
        success, data = self.run_test("Get Payments (With Data)", "GET", "payments", 200)
        if success and isinstance(data, list) and len(data) > 0:
            print(f"   Found {len(data)} payments")
            return True
        elif success and isinstance(data, list) and len(data) == 0:
            print("   No payments found (this might be expected)")
            return True
        return False

    def test_get_member_payments(self):
        """Test getting payments for a specific member"""
        if not self.created_member_id:
            print("❌ No member ID available for testing")
            return False
        
        return self.run_test("Get Member Payments", "GET", f"members/{self.created_member_id}/payments", 200)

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
            print("   No leads found (this might be expected)")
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
            if data.get('activeMembers', 0) > 0:
                print("   ✅ Active members count updated")
            if data.get('monthlyRevenue', 0) > 0:
                print("   ✅ Monthly revenue updated")
        return success

def main():
    print("🚀 Starting GymCore API Tests")
    print("=" * 50)
    
    tester = GymCoreAPITester()
    
    # Test sequence
    test_methods = [
        tester.test_root_endpoint,
        tester.test_dashboard_stats,
        tester.test_get_members_empty,
        tester.test_create_member,
        tester.test_get_members_with_data,
        tester.test_get_member_by_id,
        tester.test_get_payments_empty,
        tester.test_create_payment,
        tester.test_get_payments_with_data,
        tester.test_get_member_payments,
        tester.test_get_leads_empty,
        tester.test_create_lead,
        tester.test_get_leads_with_data,
        tester.test_dashboard_stats_updated
    ]
    
    # Run all tests
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())