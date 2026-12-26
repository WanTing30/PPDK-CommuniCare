import sqlite3

db_path = r"D:\PPDK-CommuniCare\backup\ppdk_backup.db"

connection = sqlite3.connect(db_path)
cursor = connection.cursor()

print("===== DATABASE INTEGRITY =====")

cursor.execute("PRAGMA integrity_check")
print("Integrity:", cursor.fetchone()[0])

print("\n===== FOREIGN KEY CHECK =====")

cursor.execute("PRAGMA foreign_key_check")
errors = cursor.fetchall()

if errors:
    print("Foreign key problems found:")
    for error in errors:
        print(error)
else:
    print("No foreign key problems!")

connection.close()

'''import sqlite3

db_path = r"D:\PPDK-CommuniCare\backup\ppdk_backup.db"

connection = sqlite3.connect(db_path)
cursor = connection.cursor()

cursor.execute("""
    SELECT name FROM sqlite_master
    WHERE type = 'table'
    ORDER BY name
""")

tables = cursor.fetchall()

print("\n===== DATABASE TABLES =====")

for (table,) in tables:
    cursor.execute(f'SELECT COUNT(*) FROM "{table}"')
    count = cursor.fetchone()[0]
    print(f"{table}: {count} records")

connection.close()'''
