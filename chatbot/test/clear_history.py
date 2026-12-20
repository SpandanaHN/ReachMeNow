import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, delete, Column, String, DateTime, Text
from sqlalchemy.orm import declarative_base

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL")

Base = declarative_base()

class ConversationMessage(Base):
    __tablename__ = "conversation_messages"
    
    id = Column(String, primary_key=True)
    user_id = Column(String, index=True)
    role = Column(String)
    content = Column(Text)
    timestamp = Column(DateTime)

engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    # Delete all messages for user aayush_001
    stmt = delete(ConversationMessage).where(ConversationMessage.user_id == "aayush_001")
    result = conn.execute(stmt)
    conn.commit()
    
    print(f"Deleted {result.rowcount} messages for user aayush_001")
