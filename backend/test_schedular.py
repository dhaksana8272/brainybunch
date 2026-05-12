from app.models.db import SessionLocal
from app.utils.schedular import check_email_deadlines

def run_scheduler():
    db = SessionLocal()
    
    print("Running scheduler check...")
    check_email_deadlines(db)
    
    db.close()
    print("Done!")

if __name__ == "__main__":
    run_scheduler()