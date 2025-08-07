from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, date, timedelta
from enum import Enum


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums
class BillingStatus(str, Enum):
    UNPAID = "Unpaid"
    PARTIALLY_PAID = "Partially Paid"
    PAID = "Paid"
    OVERDUE = "Overdue"

class PaymentMethod(str, Enum):
    CASH = "Cash"
    CARD = "Card"
    BANK_TRANSFER = "Bank Transfer"

class LeadStatus(str, Enum):
    NEW = "New"
    CONTACTED = "Contacted"
    CONVERTED = "Converted"
    LOST = "Lost"

# Models
class MembershipPlan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    amount: float
    intervalDays: int  # e.g., 30, 90, 365

class MembershipPlanCreate(BaseModel):
    name: str
    description: str
    amount: float
    intervalDays: int

class Member(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    email: str
    joinDate: date
    planId: str
    notes: Optional[str] = ""

class MemberCreate(BaseModel):
    name: str
    phone: str
    email: str
    joinDate: date
    planId: str
    notes: Optional[str] = ""

class BillingCycle(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    memberId: str
    startDate: date
    dueDate: date
    amountDue: float
    status: BillingStatus = BillingStatus.UNPAID

class BillingCycleCreate(BaseModel):
    memberId: str
    startDate: date
    dueDate: date
    amountDue: float
    status: BillingStatus = BillingStatus.UNPAID

class Payment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    billingCycleId: str
    amount: float
    date: date
    method: PaymentMethod

class PaymentCreate(BaseModel):
    billingCycleId: str
    amount: float
    date: date
    method: PaymentMethod

class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    email: str
    source: str
    status: LeadStatus = LeadStatus.NEW
    followUpDate: date
    notes: Optional[str] = ""

class LeadCreate(BaseModel):
    name: str
    phone: str
    email: str
    source: str
    status: LeadStatus = LeadStatus.NEW
    followUpDate: date
    notes: Optional[str] = ""

class DashboardStats(BaseModel):
    totalMembers: int
    activeBillingCycles: int
    monthlyRevenue: float
    overdueCycles: int
    unpaidAmount: float

class MemberWithPlanAndCycle(BaseModel):
    member: Member
    plan: Optional[MembershipPlan] = None
    currentCycle: Optional[BillingCycle] = None

class MemberDetail(BaseModel):
    member: Member
    plan: MembershipPlan
    currentCycle: Optional[BillingCycle] = None
    billingHistory: List[BillingCycle] = []

class BillingCycleWithPayments(BaseModel):
    cycle: BillingCycle
    payments: List[Payment] = []
    member: Member
    totalPaid: float = 0

# Helper Functions
async def create_billing_cycle_for_member(member: Member):
    """Create initial billing cycle when member joins using their plan"""
    try:
        # Get the member's plan
        plan = await db.membership_plans.find_one({"id": member.planId})
        if not plan:
            logger.error(f"Plan not found for member {member.id}")
            return
        
        start_date = member.joinDate
        due_date = start_date + timedelta(days=plan['intervalDays'])
        
        billing_cycle = BillingCycle(
            memberId=member.id,
            startDate=start_date,
            dueDate=due_date,
            amountDue=plan['amount'],
            status=BillingStatus.UNPAID
        )
        
        cycle_data = billing_cycle.dict()
        cycle_data['startDate'] = cycle_data['startDate'].isoformat()
        cycle_data['dueDate'] = cycle_data['dueDate'].isoformat()
        
        await db.billing_cycles.insert_one(cycle_data)
        logger.info(f"Created billing cycle for member {member.id} with plan {plan['name']}")
        return billing_cycle
    except Exception as e:
        logger.error(f"Failed to create billing cycle: {e}")
        raise

async def update_billing_status(billing_cycle_id: str):
    """Update billing cycle status based on payments received"""
    try:
        # Get the billing cycle
        cycle = await db.billing_cycles.find_one({"id": billing_cycle_id})
        if not cycle:
            return
        
        # Calculate total payments for this billing cycle
        payments_cursor = db.payments.find({"billingCycleId": billing_cycle_id})
        total_paid = 0
        async for payment in payments_cursor:
            total_paid += payment.get('amount', 0)
        
        # Update status based on payment amount
        new_status = BillingStatus.UNPAID
        if total_paid >= cycle['amountDue']:
            new_status = BillingStatus.PAID
        elif total_paid > 0:
            new_status = BillingStatus.PARTIALLY_PAID
        
        # Update the billing cycle
        await db.billing_cycles.update_one(
            {"id": billing_cycle_id},
            {"$set": {"status": new_status}}
        )
        
        # If paid, create next billing cycle
        if new_status == BillingStatus.PAID:
            await advance_billing_cycle(billing_cycle_id)
        
        logger.info(f"Updated billing cycle {billing_cycle_id} status to {new_status}")
    except Exception as e:
        logger.error(f"Failed to update billing status: {e}")

async def advance_billing_cycle(billing_cycle_id: str):
    """Create next billing cycle when current one is paid"""
    try:
        # Get current billing cycle and member
        cycle = await db.billing_cycles.find_one({"id": billing_cycle_id})
        member = await db.members.find_one({"id": cycle['memberId']})
        plan = await db.membership_plans.find_one({"id": member['planId']})
        
        if not cycle or not member or not plan:
            return
        
        # Create next billing cycle
        next_start = datetime.fromisoformat(cycle['dueDate']).date()
        next_due = next_start + timedelta(days=plan['intervalDays'])
        
        next_cycle = BillingCycle(
            memberId=member['id'],
            startDate=next_start,
            dueDate=next_due,
            amountDue=plan['amount'],
            status=BillingStatus.UNPAID
        )
        
        cycle_data = next_cycle.dict()
        cycle_data['startDate'] = cycle_data['startDate'].isoformat()
        cycle_data['dueDate'] = cycle_data['dueDate'].isoformat()
        
        await db.billing_cycles.insert_one(cycle_data)
        logger.info(f"Advanced billing cycle for member {member['id']} using plan {plan['name']}")
    except Exception as e:
        logger.error(f"Failed to advance billing cycle: {e}")

async def mark_overdue_cycles():
    """Mark overdue billing cycles (called daily)"""
    try:
        today = date.today().isoformat()
        await db.billing_cycles.update_many(
            {
                "status": {"$in": [BillingStatus.UNPAID, BillingStatus.PARTIALLY_PAID]},
                "dueDate": {"$lt": today}
            },
            {"$set": {"status": BillingStatus.OVERDUE}}
        )
        logger.info("Marked overdue billing cycles")
    except Exception as e:
        logger.error(f"Failed to mark overdue cycles: {e}")

# Routes
@api_router.get("/")
async def root():
    return {"message": "GymCore Membership Plans API is running"}

# Dashboard
@api_router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard_stats():
    try:
        # Get total members
        total_members = await db.members.count_documents({})
        
        # Get active billing cycles (not paid)
        active_cycles = await db.billing_cycles.count_documents({
            "status": {"$ne": BillingStatus.PAID}
        })
        
        # Get overdue cycles
        overdue_cycles = await db.billing_cycles.count_documents({
            "status": BillingStatus.OVERDUE
        })
        
        # Calculate monthly revenue (payments in current month)
        current_month = datetime.now().month
        current_year = datetime.now().year
        
        payments_cursor = db.payments.find({
            "$expr": {
                "$and": [
                    {"$eq": [{"$month": {"$dateFromString": {"dateString": "$date"}}}, current_month]},
                    {"$eq": [{"$year": {"$dateFromString": {"dateString": "$date"}}}, current_year]}
                ]
            }
        })
        
        monthly_revenue = 0
        async for payment in payments_cursor:
            monthly_revenue += payment.get('amount', 0)
        
        # Calculate unpaid amount
        unpaid_cycles_cursor = db.billing_cycles.find({
            "status": {"$in": [BillingStatus.UNPAID, BillingStatus.PARTIALLY_PAID, BillingStatus.OVERDUE]}
        })
        
        unpaid_amount = 0
        async for cycle in unpaid_cycles_cursor:
            # Get payments for this cycle
            payments_cursor = db.payments.find({"billingCycleId": cycle['id']})
            paid_amount = 0
            async for payment in payments_cursor:
                paid_amount += payment.get('amount', 0)
            
            unpaid_amount += max(0, cycle.get('amountDue', 0) - paid_amount)
        
        return DashboardStats(
            totalMembers=total_members,
            activeBillingCycles=active_cycles,
            monthlyRevenue=monthly_revenue,
            overdueCycles=overdue_cycles,
            unpaidAmount=unpaid_amount
        )
    except Exception as e:
        logger.error(f"Dashboard stats error: {e}")
        return DashboardStats(
            totalMembers=0, activeBillingCycles=0, monthlyRevenue=0, 
            overdueCycles=0, unpaidAmount=0
        )

# Membership Plans
@api_router.post("/membership-plans", response_model=MembershipPlan)
async def create_membership_plan(plan: MembershipPlanCreate):
    try:
        plan_dict = plan.dict()
        plan_obj = MembershipPlan(**plan_dict)
        plan_data = plan_obj.dict()
        await db.membership_plans.insert_one(plan_data)
        return plan_obj
    except Exception as e:
        logger.error(f"Create membership plan error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create membership plan")

@api_router.get("/membership-plans", response_model=List[MembershipPlan])
async def get_membership_plans():
    try:
        plans_cursor = db.membership_plans.find().sort("name", 1)
        plans = []
        async for plan in plans_cursor:
            plans.append(MembershipPlan(**plan))
        return plans
    except Exception as e:
        logger.error(f"Get membership plans error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get membership plans")

@api_router.get("/membership-plans/{plan_id}", response_model=MembershipPlan)
async def get_membership_plan(plan_id: str):
    try:
        plan = await db.membership_plans.find_one({"id": plan_id})
        if plan:
            return MembershipPlan(**plan)
        raise HTTPException(status_code=404, detail="Membership plan not found")
    except Exception as e:
        logger.error(f"Get membership plan error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get membership plan")

@api_router.put("/membership-plans/{plan_id}", response_model=MembershipPlan)
async def update_membership_plan(plan_id: str, plan: MembershipPlanCreate):
    try:
        plan_dict = plan.dict()
        result = await db.membership_plans.update_one(
            {"id": plan_id},
            {"$set": plan_dict}
        )
        if result.matched_count:
            updated_plan = await db.membership_plans.find_one({"id": plan_id})
            return MembershipPlan(**updated_plan)
        raise HTTPException(status_code=404, detail="Membership plan not found")
    except Exception as e:
        logger.error(f"Update membership plan error: {e}")
        raise HTTPException(status_code=500, detail="Failed to update membership plan")

@api_router.delete("/membership-plans/{plan_id}")
async def delete_membership_plan(plan_id: str):
    try:
        # Check if plan exists first
        existing_plan = await db.membership_plans.find_one({"id": plan_id})
        if not existing_plan:
            raise HTTPException(status_code=404, detail="Membership plan not found")
        
        # Check if any members are using this plan
        member_count = await db.members.count_documents({"planId": plan_id})
        if member_count > 0:
            raise HTTPException(status_code=400, detail=f"Cannot delete plan - {member_count} members are using this plan. Please reassign members to different plans first.")
        
        result = await db.membership_plans.delete_one({"id": plan_id})
        if result.deleted_count:
            return {"message": "Membership plan deleted successfully"}
        raise HTTPException(status_code=404, detail="Membership plan not found")
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"Delete membership plan error: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete membership plan")

# Members
@api_router.post("/members", response_model=Member)
async def create_member(member: MemberCreate, background_tasks: BackgroundTasks):
    try:
        # Verify the plan exists
        plan = await db.membership_plans.find_one({"id": member.planId})
        if not plan:
            raise HTTPException(status_code=400, detail="Invalid membership plan ID")
        
        member_dict = member.dict()
        member_dict['joinDate'] = member_dict['joinDate'].isoformat()
        member_obj = Member(**member_dict)
        
        # Insert member
        member_data = member_obj.dict()
        member_data['joinDate'] = member_dict['joinDate']
        await db.members.insert_one(member_data)
        
        # Create initial billing cycle
        background_tasks.add_task(create_billing_cycle_for_member, member_obj)
        
        return member_obj
    except Exception as e:
        logger.error(f"Create member error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create member")

@api_router.get("/members", response_model=List[MemberWithPlanAndCycle])
async def get_members():
    try:
        members_cursor = db.members.find().sort("joinDate", -1)
        result = []
        
        async for member_data in members_cursor:
            try:
                # Handle legacy members without planId
                if 'planId' not in member_data:
                    logger.warning(f"Legacy member {member_data.get('id', 'unknown')} missing planId, assigning default plan")
                    # Assign default legacy plan
                    member_data['planId'] = "266e585d-010f-4349-ad78-22f138656141"
                    # Update the member in database
                    await db.members.update_one(
                        {"id": member_data['id']},
                        {"$set": {"planId": "266e585d-010f-4349-ad78-22f138656141"}}
                    )
                
                member = Member(**member_data)
                
                # Get member's plan with error handling
                plan = await db.membership_plans.find_one({"id": member.planId})
                plan_obj = None
                if plan:
                    plan_obj = MembershipPlan(**plan)
                else:
                    # Create a default plan reference for members without valid plans
                    logger.warning(f"Member {member.id} has invalid planId: {member.planId}")
                
                # Get current billing cycle
                current_cycle = await db.billing_cycles.find_one({
                    "memberId": member.id,
                    "status": {"$ne": BillingStatus.PAID}
                }, sort=[("dueDate", 1)])
                
                cycle_obj = None
                if current_cycle:
                    cycle_obj = BillingCycle(**current_cycle)
                
                result.append(MemberWithPlanAndCycle(
                    member=member, 
                    plan=plan_obj, 
                    currentCycle=cycle_obj
                ))
            except Exception as member_error:
                logger.error(f"Error processing member {member_data.get('id', 'unknown')}: {member_error}")
                continue
        
        return result
    except Exception as e:
        logger.error(f"Get members error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get members")

@api_router.delete("/members/{member_id}")
async def delete_member(member_id: str):
    try:
        # Check if member exists first
        existing_member = await db.members.find_one({"id": member_id})
        if not existing_member:
            raise HTTPException(status_code=404, detail="Member not found")
        
        # Get all billing cycles for this member
        billing_cycles = []
        billing_cycles_cursor = db.billing_cycles.find({"memberId": member_id})
        async for cycle in billing_cycles_cursor:
            billing_cycles.append(cycle['id'])
        
        # Delete all payments for these billing cycles
        if billing_cycles:
            await db.payments.delete_many({"billingCycleId": {"$in": billing_cycles}})
        
        # Delete all billing cycles for this member
        await db.billing_cycles.delete_many({"memberId": member_id})
        
        # Finally, delete the member
        result = await db.members.delete_one({"id": member_id})
        if result.deleted_count:
            return {"message": f"Member and related data deleted successfully. Removed {len(billing_cycles)} billing cycles."}
        raise HTTPException(status_code=404, detail="Member not found")
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"Delete member error: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete member")

@api_router.get("/members/{member_id}", response_model=MemberDetail)
async def get_member_detail(member_id: str):
    try:
        # Get member
        member_data = await db.members.find_one({"id": member_id})
        if not member_data:
            raise HTTPException(status_code=404, detail="Member not found")
        
        member = Member(**member_data)
        
        # Get member's plan
        plan_data = await db.membership_plans.find_one({"id": member.planId})
        if not plan_data:
            raise HTTPException(status_code=404, detail="Member's plan not found")
        
        plan = MembershipPlan(**plan_data)
        
        # Get current billing cycle
        current_cycle = await db.billing_cycles.find_one({
            "memberId": member_id,
            "status": {"$ne": BillingStatus.PAID}
        }, sort=[("dueDate", 1)])
        
        cycle_obj = None
        if current_cycle:
            cycle_obj = BillingCycle(**current_cycle)
        
        # Get billing history
        billing_history = []
        history_cursor = db.billing_cycles.find({"memberId": member_id}).sort("startDate", -1).limit(10)
        async for cycle_data in history_cursor:
            billing_history.append(BillingCycle(**cycle_data))
        
        return MemberDetail(
            member=member,
            plan=plan,
            currentCycle=cycle_obj,
            billingHistory=billing_history
        )
    except Exception as e:
        logger.error(f"Get member detail error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get member detail")

# Billing Cycles
@api_router.get("/billing-cycles", response_model=List[BillingCycle])
async def get_billing_cycles():
    try:
        cycles_cursor = db.billing_cycles.find().sort("dueDate", 1)
        cycles = []
        async for cycle in cycles_cursor:
            cycles.append(BillingCycle(**cycle))
        return cycles
    except Exception as e:
        logger.error(f"Get billing cycles error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get billing cycles")

@api_router.get("/billing-cycles/unpaid", response_model=List[BillingCycle])
async def get_unpaid_billing_cycles():
    try:
        cycles_cursor = db.billing_cycles.find({
            "status": {"$in": [BillingStatus.UNPAID, BillingStatus.PARTIALLY_PAID, BillingStatus.OVERDUE]}
        }).sort("dueDate", 1)
        
        cycles = []
        async for cycle in cycles_cursor:
            cycles.append(BillingCycle(**cycle))
        return cycles
    except Exception as e:
        logger.error(f"Get unpaid billing cycles error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get unpaid billing cycles")

@api_router.get("/billing-cycles/{cycle_id}", response_model=BillingCycleWithPayments)
async def get_billing_cycle_detail(cycle_id: str):
    try:
        # Get billing cycle
        cycle_data = await db.billing_cycles.find_one({"id": cycle_id})
        if not cycle_data:
            raise HTTPException(status_code=404, detail="Billing cycle not found")
        
        cycle = BillingCycle(**cycle_data)
        
        # Get member with error handling
        member_data = await db.members.find_one({"id": cycle.memberId})
        member = None
        if member_data:
            try:
                member = Member(**member_data)
            except Exception as member_error:
                logger.warning(f"Error processing member {cycle.memberId}: {member_error}")
                member = None
        
        # Get payments for this cycle
        payments = []
        total_paid = 0
        payments_cursor = db.payments.find({"billingCycleId": cycle_id}).sort("date", -1)
        async for payment_data in payments_cursor:
            payment = Payment(**payment_data)
            payments.append(payment)
            total_paid += payment.amount
        
        return BillingCycleWithPayments(
            cycle=cycle,
            payments=payments,
            member=member,
            totalPaid=total_paid
        )
    except Exception as e:
        logger.error(f"Get billing cycle detail error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get billing cycle detail")

@api_router.get("/members/{member_id}/billing-history", response_model=List[BillingCycle])
async def get_member_billing_history(member_id: str):
    try:
        cycles_cursor = db.billing_cycles.find({"memberId": member_id}).sort("startDate", -1)
        cycles = []
        async for cycle in cycles_cursor:
            cycles.append(BillingCycle(**cycle))
        return cycles
    except Exception as e:
        logger.error(f"Get member billing history error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get member billing history")

# Payments
@api_router.post("/payments", response_model=Payment)
async def create_payment(payment: PaymentCreate, background_tasks: BackgroundTasks):
    try:
        payment_dict = payment.dict()
        payment_dict['date'] = payment_dict['date'].isoformat()
        payment_obj = Payment(**payment_dict)
        
        # Insert payment
        payment_data = payment_obj.dict()
        payment_data['date'] = payment_dict['date']
        await db.payments.insert_one(payment_data)
        
        # Update billing cycle status
        background_tasks.add_task(update_billing_status, payment.billingCycleId)
        
        return payment_obj
    except Exception as e:
        logger.error(f"Create payment error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create payment")

@api_router.get("/payments", response_model=List[Payment])
async def get_payments():
    try:
        payments_cursor = db.payments.find().sort("date", -1)
        payments = []
        async for payment_data in payments_cursor:
            try:
                # Only process payments that have billingCycleId (new format)
                if 'billingCycleId' in payment_data:
                    payments.append(Payment(**payment_data))
                else:
                    logger.warning(f"Skipping legacy payment record: {payment_data.get('id', 'unknown')}")
            except Exception as payment_error:
                logger.error(f"Error processing payment {payment_data.get('id', 'unknown')}: {payment_error}")
                continue
        return payments
    except Exception as e:
        logger.error(f"Get payments error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get payments")

@api_router.get("/billing-cycles/{cycle_id}/payments", response_model=List[Payment])
async def get_cycle_payments(cycle_id: str):
    try:
        payments_cursor = db.payments.find({"billingCycleId": cycle_id}).sort("date", -1)
        payments = []
        async for payment in payments_cursor:
            payments.append(Payment(**payment))
        return payments
    except Exception as e:
        logger.error(f"Get cycle payments error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get cycle payments")

# Leads (unchanged)
@api_router.post("/leads", response_model=Lead)
async def create_lead(lead: LeadCreate):
    try:
        lead_dict = lead.dict()
        lead_dict['followUpDate'] = lead_dict['followUpDate'].isoformat()
        lead_obj = Lead(**lead_dict)
        lead_data = lead_obj.dict()
        lead_data['followUpDate'] = lead_dict['followUpDate']
        await db.leads.insert_one(lead_data)
        return lead_obj
    except Exception as e:
        logger.error(f"Create lead error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create lead")

@api_router.get("/leads", response_model=List[Lead])
async def get_leads():
    try:
        leads_cursor = db.leads.find().sort("followUpDate", 1)
        leads = []
        async for lead in leads_cursor:
            leads.append(Lead(**lead))
        return leads
    except Exception as e:
        logger.error(f"Get leads error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get leads")

# Maintenance endpoint to mark overdue cycles
@api_router.post("/maintenance/mark-overdue")
async def mark_overdue_cycles_endpoint(background_tasks: BackgroundTasks):
    background_tasks.add_task(mark_overdue_cycles)
    return {"message": "Marking overdue cycles in background"}

# SMS Payment Reminder endpoint
@api_router.post("/maintenance/send-payment-reminders")
async def send_payment_reminders_endpoint(background_tasks: BackgroundTasks):
    """Send SMS payment reminders for unpaid billing cycles"""
    try:
        # Get unpaid cycles
        unpaid_cycles_cursor = db.billing_cycles.find({
            "status": {"$in": [BillingStatus.UNPAID, BillingStatus.PARTIALLY_PAID, BillingStatus.OVERDUE]}
        })
        
        reminder_count = 0
        async for cycle_data in unpaid_cycles_cursor:
            try:
                cycle = BillingCycle(**cycle_data)
                member_data = await db.members.find_one({"id": cycle.memberId})
                
                if member_data:
                    member = Member(**member_data)
                    
                    # Format SMS message as per specification
                    message = f"Hi {member.name}, your payment of ${cycle.amountDue} was due on {cycle.dueDate}. Please complete it to stay active."
                    
                    # Log SMS reminder (in production, integrate with SMS service like Twilio)
                    logger.info(f"SMS Reminder to {member.phone}: {message}")
                    
                    # TODO: Integrate with SMS service
                    # await send_sms(member.phone, message)
                    
                    reminder_count += 1
                    
            except Exception as cycle_error:
                logger.error(f"Error processing reminder for cycle {cycle_data.get('id', 'unknown')}: {cycle_error}")
                continue
        
        return {"message": f"Sent {reminder_count} payment reminders"}
        
    except Exception as e:
        logger.error(f"Send payment reminders error: {e}")
        return {"message": "Failed to send payment reminders", "error": str(e)}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()