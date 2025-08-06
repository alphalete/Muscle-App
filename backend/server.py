from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, date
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
class MemberStatus(str, Enum):
    ACTIVE = "Active"
    EXPIRED = "Expired"
    ON_HOLD = "On Hold"

class PaymentMethod(str, Enum):
    CASH = "Cash"
    CARD = "Card"
    BANK_TRANSFER = "Bank Transfer"

class PaymentStatus(str, Enum):
    PAID = "Paid"
    UNPAID = "Unpaid"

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
    status: MemberStatus = MemberStatus.ACTIVE
    notes: Optional[str] = ""

class MemberCreate(BaseModel):
    name: str
    phone: str
    email: str
    joinDate: date
    status: MemberStatus = MemberStatus.ACTIVE
    notes: Optional[str] = ""

class Payment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    memberId: str
    amount: float
    date: date
    method: PaymentMethod
    status: PaymentStatus = PaymentStatus.PAID
    dueDate: date

class PaymentCreate(BaseModel):
    memberId: str
    amount: float
    date: date
    method: PaymentMethod
    status: PaymentStatus = PaymentStatus.PAID
    dueDate: date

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
    activeMembers: int
    monthlyRevenue: float
    upcomingRenewals: int
    totalMembers: int

# Routes
@api_router.get("/")
async def root():
    return {"message": "GymCore API is running"}

# Dashboard
@api_router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard_stats():
    try:
        # Get active members count
        active_members = await db.members.count_documents({"status": MemberStatus.ACTIVE})
        
        # Get total members count
        total_members = await db.members.count_documents({})
        
        # Get monthly revenue (current month paid payments)
        current_month = datetime.now().month
        current_year = datetime.now().year
        
        payments_cursor = db.payments.find({
            "status": PaymentStatus.PAID,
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
        
        # Get upcoming renewals (due in next 7 days)
        from datetime import timedelta
        next_week = datetime.now().date() + timedelta(days=7)
        upcoming_renewals = await db.payments.count_documents({
            "status": PaymentStatus.UNPAID,
            "dueDate": {"$lte": next_week.isoformat()}
        })
        
        return DashboardStats(
            activeMembers=active_members,
            monthlyRevenue=monthly_revenue,
            upcomingRenewals=upcoming_renewals,
            totalMembers=total_members
        )
    except Exception as e:
        logger.error(f"Dashboard stats error: {e}")
        return DashboardStats(activeMembers=0, monthlyRevenue=0, upcomingRenewals=0, totalMembers=0)

# Members
@api_router.post("/members", response_model=Member)
async def create_member(member: MemberCreate):
    try:
        member_dict = member.dict()
        member_dict['joinDate'] = member_dict['joinDate'].isoformat()
        member_obj = Member(**member_dict)
        # Convert the member object to dict and ensure dates are strings for MongoDB
        member_data = member_obj.dict()
        member_data['joinDate'] = member_dict['joinDate']  # Use the ISO string
        await db.members.insert_one(member_data)
        return member_obj
    except Exception as e:
        logger.error(f"Create member error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create member")

@api_router.get("/members", response_model=List[Member])
async def get_members():
    try:
        members_cursor = db.members.find().sort("joinDate", -1)
        members = []
        async for member in members_cursor:
            members.append(Member(**member))
        return members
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

# Payments
@api_router.post("/payments", response_model=Payment)
async def create_payment(payment: PaymentCreate):
    try:
        payment_dict = payment.dict()
        payment_dict['date'] = payment_dict['date'].isoformat()
        payment_dict['dueDate'] = payment_dict['dueDate'].isoformat()
        payment_obj = Payment(**payment_dict)
        # Convert the payment object to dict and ensure dates are strings for MongoDB
        payment_data = payment_obj.dict()
        payment_data['date'] = payment_dict['date']  # Use the ISO string
        payment_data['dueDate'] = payment_dict['dueDate']  # Use the ISO string
        await db.payments.insert_one(payment_data)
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

@api_router.get("/members/{member_id}/payments", response_model=List[Payment])
async def get_member_payments(member_id: str):
    try:
        payments_cursor = db.payments.find({"memberId": member_id}).sort("date", -1)
        payments = []
        async for payment in payments_cursor:
            payments.append(Payment(**payment))
        return payments
    except Exception as e:
        logger.error(f"Get member payments error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get member payments")

# Leads
@api_router.post("/leads", response_model=Lead)
async def create_lead(lead: LeadCreate):
    try:
        lead_dict = lead.dict()
        lead_dict['followUpDate'] = lead_dict['followUpDate'].isoformat()
        lead_obj = Lead(**lead_dict)
        # Convert the lead object to dict and ensure dates are strings for MongoDB
        lead_data = lead_obj.dict()
        lead_data['followUpDate'] = lead_dict['followUpDate']  # Use the ISO string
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