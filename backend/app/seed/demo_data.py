"""Demo directory copied from the dashboard's branch, team, and collection records.

Development tokens are `dev-` plus the lowercased principal id. They are created
only when SEED_DEMO_DATA is enabled.
"""

from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.security import hash_token, normalize_phone
from app.models import Branch, Customer, CustomerAccessGrant, Employee, Loan, Principal

BRANCHES = [
    ("GL-CHN-01", "Chennai – Anna Nagar", "Chennai"),
    ("GL-BLR-01", "Bangalore – Indiranagar", "Bangalore"),
    ("GL-CBE-01", "Coimbatore – RS Puram", "Coimbatore"),
    ("GL-TRY-01", "Trichy – Thillai Nagar", "Trichy"),
    ("GL-MDU-01", "Madurai – KK Nagar", "Madurai"),
    ("GL-SLM-01", "Salem – Fairlands", "Salem"),
    ("GL-ERD-01", "Erode – Brough Road", "Erode"),
    ("GL-TPR-01", "Tiruppur – Avinashi Road", "Tiruppur"),
    ("GL-VLR-01", "Vellore – Katpadi", "Vellore"),
    ("GL-TNJ-01", "Thanjavur – Medical College Road", "Thanjavur"),
    ("GL-HSR-01", "Hosur – SIPCOT", "Hosur"),
    ("GL-TUT-01", "Tuticorin – Palayamkottai Road", "Tuticorin"),
]

# id, name, role, city, phone, status. Credit officers are intentionally excluded.
EMPLOYEES = [
    ("EMP-1001", "Priya Suresh", "COLLECTION_AGENT", "Chennai", "98400 11221", "ACTIVE"),
    ("EMP-1002", "Ananya Gowda", "COLLECTION_AGENT", "Bangalore", "99001 44556", "ACTIVE"),
    ("EMP-1003", "Lakshmi Narayanan", "BRANCH_MANAGER", "Chennai", "98400 11880", "ACTIVE"),
    ("EMP-1004", "Senthil N", "COLLECTION_AGENT", "Coimbatore", "98422 77881", "ACTIVE"),
    ("EMP-1005", "Divya Rao", "BRANCH_MANAGER", "Bangalore", "99001 22009", "ACTIVE"),
    ("EMP-1006", "Revathi D", "COLLECTION_AGENT", "Trichy", "97891 33440", "ACTIVE"),
    ("EMP-1007", "Ganesh P", "COLLECTION_AGENT", "Madurai", "98421 55670", "ACTIVE"),
    ("EMP-1008", "Vignesh Kumar", "BRANCH_MANAGER", "Salem", "98944 22018", "ACTIVE"),
    ("EMP-1009", "Murali S", "BRANCH_STAFF", "Erode", "98427 11990", "ACTIVE"),
    ("EMP-1010", "Shalini V", "COLLECTION_AGENT", "Tiruppur", "97893 44112", "ON_LEAVE"),
    ("EMP-1011", "Sanjay V", "COLLECTION_AGENT", "Vellore", "98943 66721", "ACTIVE"),
    ("EMP-1012", "Srinivas Kumar", "BRANCH_MANAGER", "Coimbatore", "98422 11009", "ACTIVE"),
    ("EMP-1014", "Vikram J", "COLLECTION_AGENT", "Hosur", "98402 33119", "ACTIVE"),
    ("EMP-1015", "Anitha C", "BRANCH_STAFF", "Tuticorin", "98652 44108", "ACTIVE"),
    ("EMP-1017", "Thendral M", "COLLECTION_AGENT", "Madurai", "94880 22109", "ACTIVE"),
    ("EMP-1018", "Rohit Shenoy", "COLLECTION_AGENT", "Bangalore", "97312 00845", "ACTIVE"),
    ("EMP-1019", "Karthik R", "COLLECTION_AGENT", "Chennai", "98410 66772", "ACTIVE"),
    ("EMP-1020", "Naveen Raj", "COLLECTION_AGENT", "Coimbatore", "90037 44120", "ACTIVE"),
    ("EMP-1021", "Meena Iyer", "BRANCH_STAFF", "Chennai", "98400 22001", "ACTIVE"),
]

# customer_id, name, mobile, city, loan_id, product, emi, due, outstanding, agent, status
CUSTOMERS = [
    ("CUS-10021", "Meera Iyer", "98400 11221", "Chennai", "GL-88211", "Personal Loan", "8450", "2026-11-24", "185400", "Priya Suresh", "PAID"),
    ("CUS-10034", "Rohit Shenoy", "99001 44556", "Bangalore", "GL-77402", "MSME Working Capital", "22000", "2026-11-22", "640000", "Ananya Gowda", "OVERDUE"),
    ("CUS-10048", "Kavitha M", "98422 77881", "Coimbatore", "GL-66190", "Gold Loan", "6800", "2026-11-26", "96000", "Senthil N", "PENDING"),
    ("CUS-10055", "Karthikeyan S", "97891 33440", "Trichy", "GL-55112", "Two-Wheeler", "4250", "2026-11-20", "48900", "Revathi D", "OVERDUE"),
    ("CUS-10061", "Meenakshi Sundaram", "98421 55670", "Madurai", "GL-44028", "Affordable Housing", "18600", "2026-11-28", "980000", "Ganesh P", "PENDING"),
    ("CUS-10070", "Vignesh Kumar", "98944 22018", "Salem", "GL-33901", "Personal Loan", "7200", "2026-11-18", "112000", "Nithya R", "OVERDUE"),
    ("CUS-10082", "Anandhi Palanisamy", "98427 11990", "Erode", "GL-22876", "Education Loan", "9100", "2026-11-24", "345000", "Murali S", "PAID"),
    ("CUS-10091", "Pradeep Ganesan", "97893 44112", "Tiruppur", "GL-11954", "Gold Loan", "5400", "2026-11-25", "158000", "Shalini V", "PARTIALLY_PAID"),
    ("CUS-10104", "Fathima Banu", "98943 66721", "Vellore", "GL-90812", "MSME Working Capital", "16500", "2026-11-30", "820000", "Sanjay V", "PENDING"),
    ("CUS-10118", "Rajendran P", "94435 22880", "Thanjavur", "GL-80765", "Two-Wheeler", "3850", "2026-11-24", "36500", "Bhuvana S", "PAID"),
    ("CUS-10127", "Nithya Krishnan", "98402 33119", "Hosur", "GL-70644", "Personal Loan", "7800", "2026-11-21", "210000", "Vikram J", "OVERDUE"),
    ("CUS-10133", "Jeyaraj M", "98652 44108", "Tuticorin", "GL-60521", "Affordable Housing", "14200", "2026-11-29", "1240000", "Anitha C", "PENDING"),
    ("CUS-10141", "Selvi A", "94880 22109", "Madurai", "GL-50490", "Gold Loan", "4900", "2026-11-24", "72000", "Thendral M", "PAID"),
    ("CUS-10152", "Imran Pasha", "97312 00845", "Bangalore", "GL-40388", "Personal Loan", "6150", "2026-11-27", "124000", "Rohit Shenoy", "PARTIALLY_PAID"),
    ("CUS-10160", "Arun Kumar", "98410 66772", "Chennai", "GL-30217", "Two-Wheeler", "3200", "2026-11-25", "28400", "Karthik R", "PENDING"),
    ("CUS-10174", "Aishwarya P", "90037 44120", "Coimbatore", "GL-20109", "Education Loan", "8900", "2026-12-02", "275000", "Naveen Raj", "PENDING"),
]


def dev_token(principal_id: str) -> str:
    return f"dev-{principal_id.lower()}"


def seed_demo(db: Session) -> None:
    if db.get(Principal, "CHR-001") is not None:
        return
    cities = {}
    for branch_id, name, city in BRANCHES:
        db.add(Branch(id=branch_id, name=name, city=city, status="ACTIVE"))
        cities[city] = branch_id
    agents: dict[str, str] = {}
    for employee_id, name, role, city, phone, status in EMPLOYEES:
        db.add(
            Employee(
                id=employee_id,
                name=name,
                role=role,
                branch_id=cities[city],
                phone_e164=normalize_phone(phone),
                email=f"{name.lower().replace(' ', '.')}@intalksai.com",
                status=status,
            )
        )
        db.add(
            Principal(
                id=employee_id,
                principal_type="EMPLOYEE",
                name=name,
                employee_id=employee_id,
                token_hash=hash_token(dev_token(employee_id)),
                active=True,
            )
        )
        agents[name] = employee_id
    db.add(
        Principal(
            id="CHR-001",
            principal_type="CHAIRMAN",
            name="Chairman",
            employee_id=None,
            token_hash=hash_token(dev_token("CHR-001")),
            active=True,
        )
    )
    for row in CUSTOMERS:
        customer_id, name, mobile, city, loan_id, product, emi, due, outstanding, agent, status = row
        db.add(
            Customer(
                id=customer_id,
                name=name,
                phone_e164=normalize_phone(mobile),
                branch_id=cities[city],
                assigned_employee_id=agents.get(agent),
                status=status,
            )
        )
        db.add(
            Loan(
                id=loan_id,
                customer_id=customer_id,
                product=product,
                emi_amount=Decimal(emi),
                due_date=date.fromisoformat(due),
                outstanding=Decimal(outstanding),
            )
        )
    db.add(
        CustomerAccessGrant(
            id="GR-1021-10160",
            customer_id="CUS-10160",
            employee_id="EMP-1021",
            granted_by="CHR-001",
            reason="Explicit branch desk coverage",
        )
    )
    db.commit()
