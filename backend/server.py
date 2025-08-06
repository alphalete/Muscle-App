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
class Member(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    email: str
    joinDate: date
    billingIntervalDays: int = 30  # Default to 30 days
    notes: Optional[str] = ""

class MemberCreate(BaseModel):
    name: str
    phone: str
    email: str
    joinDate: date
    billingIntervalDays: int = 30
    notes: Optional[str] = ""

class BillingCycle(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    memberId: str
    startDate: date
    dueDate: date
    amountDue: float = 300.0  # Default monthly fee
    status: BillingStatus = BillingStatus.UNPAID

class BillingCycleCreate(BaseModel):
    memberId: str
    startDate: date
    dueDate: date
    amountDue: float = 300.0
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

class MemberWithCurrentCycle(BaseModel):
    member: Member
    currentCycle: Optional[BillingCycle] = None

# Helper Functions
async def create_billing_cycle_for_member(member: Member):
    """Create initial billing cycle when member joins"""
    try:
        start_date = member.joinDate
        due_date = start_date + timedelta(days=member.billingIntervalDays)
        
        billing_cycle = BillingCycle(
            memberId=member.id,
            startDate=start_date,
            dueDate=due_date,
            amountDue=300.0,  # Default amount
            status=BillingStatus.UNPAID
        )
        
        cycle_data = billing_cycle.dict()
        cycle_data['startDate'] = cycle_data['startDate'].isoformat()
        cycle_data['dueDate'] = cycle_data['dueDate'].isoformat()
        
        await db.billing_cycles.insert_one(cycle_data)
        logger.info(f"Created billing cycle for member {member.id}")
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
        
        if not cycle or not member:
            return
        
        # Create next billing cycle
        next_start = datetime.fromisoformat(cycle['dueDate']).date()
        next_due = next_start + timedelta(days=member['billingIntervalDays'])
        
        next_cycle = BillingCycle(
            memberId=member['id'],
            startDate=next_start,
            dueDate=next_due,
            amountDue=cycle['amountDue'],
            status=BillingStatus.UNPAID
        )
        
        cycle_data = next_cycle.dict()
        cycle_data['startDate'] = cycle_data['startDate'].isoformat()
        cycle_data['dueDate'] = cycle_data['dueDate'].isoformat()
        
        await db.billing_cycles.insert_one(cycle_data)
        logger.info(f"Advanced billing cycle for member {member['id']}")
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
    return {"message": "GymCore Billing API is running"}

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

# Members
@api_router.post("/members", response_model=Member)
async def create_member(member: MemberCreate, background_tasks: BackgroundTasks):
    try:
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

@api_router.get("/members", response_model=List[MemberWithCurrentCycle])
async def get_members():
    try:
        members_cursor = db.members.find().sort("joinDate", -1)
        result = []
        
        async for member_data in members_cursor:
            member = Member(**member_data)
            
            # Get current billing cycle
            current_cycle = await db.billing_cycles.find_one({
                "memberId": member.id,
                "status": {"$ne": BillingStatus.PAID}
            }, sort=[("dueDate", 1)])
            
            cycle_obj = None
            if current_cycle:
                cycle_obj = BillingCycle(**current_cycle)
            
            result.append(MemberWithCurrentCycle(member=member, currentCycle=cycle_obj))
        
        return result
    except Exception as e:
        logger.error(f"Get members error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get members")

@api_router.get("/members/{member_id}", response_model=Member)
async def get_member(member_id: str):
    try:
        member = await db.members.find_one({"id": member_id})
        if member:
            return Member(**member)
        raise HTTPException(status_code=404, detail="Member not found")
    except Exception as e:
        logger.error(f"Get member error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get member")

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

@api_router.get("/billing-cycles/{cycle_id}", response_model=BillingCycle)
async def get_billing_cycle(cycle_id: str):
    try:
        cycle = await db.billing_cycles.find_one({"id": cycle_id})
        if cycle:
            return BillingCycle(**cycle)
        raise HTTPException(status_code=404, detail="Billing cycle not found")
    except Exception as e:
        logger.error(f"Get billing cycle error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get billing cycle")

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
        async for payment in payments_cursor:
            payments.append(Payment(**payment))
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