from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
Service = Literal["AI chatbot", "Lead management", "Workflow automation", "Training & courses", "Other"]
Status = Literal["New", "Contacted", "Closed"]


class LeadInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    submission_id: UUID
    name: ShortText
    email: Annotated[EmailStr, Field(max_length=254)]
    phone: Annotated[str, Field(min_length=7, max_length=30, pattern=r"^\+?[0-9][0-9 ()-]*[0-9]$")]
    company: ShortText
    service: Service
    message: Annotated[str, Field(min_length=5, max_length=1500)]


class ChatTurn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    role: Literal["user", "assistant"]
    content: Annotated[str, Field(min_length=1, max_length=2500)]


class ChatInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    conversation_id: UUID
    message: Annotated[str, Field(min_length=1, max_length=1000)]
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)


class LoginInput(BaseModel):
    password: Annotated[str, Field(min_length=1, max_length=256)]


class StatusInput(BaseModel):
    status: Status
