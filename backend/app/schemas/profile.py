from pydantic import BaseModel


class ProfileRead(BaseModel):
    user_id: str
    total_xp: int
    level: int
    current_streak: int
    completed_missions: int
    total_missions: int
