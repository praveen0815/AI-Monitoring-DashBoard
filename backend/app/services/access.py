from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.errors import APIError
from app.models import Customer, CustomerAccessGrant, Employee, EmployeeCustomerCall, ManagementCall

CALLING_ROLES = {"COLLECTION_AGENT", "BRANCH_MANAGER", "BRANCH_STAFF"}

PERMISSIONS = {
    "COLLECTION_AGENT": [
        "profile.read",
        "customer.read.assigned",
        "customer.call.assigned",
        "call.read.own",
        "call.end.own",
        "transcript.read.own",
        "summary.read.own",
        "summary.generate.own",
        "follow_up.manage.own",
    ],
    "BRANCH_MANAGER": [
        "profile.read",
        "customer.read.branch",
        "customer.call.branch",
        "call.read.branch",
        "call.end.own",
        "transcript.read.own",
        "summary.read.branch",
        "summary.generate.branch",
        "follow_up.manage.own",
    ],
    "BRANCH_STAFF": [
        "profile.read",
        "customer.read.assigned_or_granted",
        "customer.call.assigned_or_granted",
        "call.read.own",
        "call.end.own",
        "transcript.read.own",
        "summary.read.own",
        "summary.generate.own",
        "follow_up.manage.own",
    ],
}


def customer_visible_to(db: Session, employee: Employee, customer: Customer) -> bool:
    if employee.role == "COLLECTION_AGENT":
        return customer.assigned_employee_id == employee.id
    if employee.role == "BRANCH_MANAGER":
        return customer.branch_id == employee.branch_id
    if employee.role == "BRANCH_STAFF":
        if customer.assigned_employee_id == employee.id:
            return True
        grant = db.scalar(
            select(CustomerAccessGrant.id).where(
                CustomerAccessGrant.employee_id == employee.id,
                CustomerAccessGrant.customer_id == customer.id,
            )
        )
        return grant is not None
    return False


def visible_customers_stmt(employee: Employee):
    stmt = select(Customer)
    if employee.role == "COLLECTION_AGENT":
        return stmt.where(Customer.assigned_employee_id == employee.id)
    if employee.role == "BRANCH_MANAGER":
        return stmt.where(Customer.branch_id == employee.branch_id)
    grant_ids = select(CustomerAccessGrant.customer_id).where(CustomerAccessGrant.employee_id == employee.id)
    return stmt.where(or_(Customer.assigned_employee_id == employee.id, Customer.id.in_(grant_ids)))


def require_visible_customer(db: Session, employee: Employee, customer_id: str) -> Customer:
    customer = db.get(Customer, customer_id)
    if customer is None or not customer_visible_to(db, employee, customer):
        raise APIError(404, "CUSTOMER_NOT_FOUND", "Customer was not found in your authorized book")
    return customer


def can_read_employee_call(employee: Employee, call: EmployeeCustomerCall) -> bool:
    if call.employee_id == employee.id:
        return True
    return employee.role == "BRANCH_MANAGER" and call.branch_id == employee.branch_id


def require_employee_call(db: Session, employee: Employee, call_id: str) -> EmployeeCustomerCall:
    call = db.get(EmployeeCustomerCall, call_id)
    if call is None or not can_read_employee_call(employee, call):
        raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
    return call


def require_own_employee_call(db: Session, employee: Employee, call_id: str) -> EmployeeCustomerCall:
    call = db.get(EmployeeCustomerCall, call_id)
    if call is None or call.employee_id != employee.id:
        raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
    return call


def require_management_call(db: Session, chairman_id: str, call_id: str) -> ManagementCall:
    call = db.get(ManagementCall, call_id)
    if call is None or call.chairman_id != chairman_id:
        raise APIError(404, "CALL_NOT_FOUND", "Call was not found")
    return call
