from ..config.settings import DATABASE_URL

if DATABASE_URL:
    from psycopg import Error as DatabaseError, connect
    from psycopg.types.json import Jsonb
