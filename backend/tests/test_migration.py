from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.models import Base

ROOT = Path(__file__).resolve().parents[1]


def test_alembic_upgrade_creates_calling_tables(tmp_path):
    database = tmp_path / "calling.db"
    url = "sqlite:///" + database.as_posix()
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "alembic"))
    config.set_main_option("sqlalchemy.url", url)
    command.upgrade(config, "head")
    inspector = inspect(create_engine(url))
    names = set(inspector.get_table_names())
    assert set(Base.metadata.tables) <= names
    command.downgrade(config, "base")
    remaining = set(inspect(create_engine(url)).get_table_names()) - {"alembic_version"}
    assert remaining == set()


def test_openapi_lists_the_calling_module(client):
    schema = client.get("/openapi.json")
    assert schema.status_code == 200
    paths = schema.json()["paths"]
    expected = [
        "/api/v1/management/employees",
        "/api/v1/management/employees/{employee_id}",
        "/api/v1/management/calls",
        "/api/v1/management/calls/{call_id}",
        "/api/v1/management/calls/{call_id}/status",
        "/api/v1/management/call-history",
        "/api/v1/management/employees/{employee_id}/call-history",
        "/api/v1/employee/me",
        "/api/v1/employee/me/permissions",
        "/api/v1/employee/customers",
        "/api/v1/employee/customers/{customer_id}",
        "/api/v1/employee/customers/{customer_id}/loans",
        "/api/v1/employee/calls",
        "/api/v1/employee/calls/{call_id}",
        "/api/v1/employee/calls/{call_id}/status",
        "/api/v1/employee/calls/{call_id}/end",
        "/api/v1/employee/call-history",
        "/api/v1/employee/follow-ups",
        "/api/v1/employee/follow-ups/{follow_up_id}",
        "/api/v1/calls/{call_id}/transcript",
        "/api/v1/calls/{call_id}/summary",
        "/api/v1/calls/{call_id}/summary/generate",
        "/api/v1/integrations/telephony/events",
    ]
    missing = [path for path in expected if path not in paths]
    assert missing == []
