import sqlite3

db_path = r"D:\PPDK-CommuniCare\backup\ppdk-communicare.db"

connection = sqlite3.connect(db_path)
cursor = connection.cursor()

print("Setting WAL mode...")
print(cursor.execute("PRAGMA journal_mode=WAL").fetchone())

print("Checkpointing database...")
print(cursor.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone())

print("Checking integrity...")
print(cursor.execute("PRAGMA integrity_check").fetchone())

connection.close()

print("Database prepared for Turso!")

