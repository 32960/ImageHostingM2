import logging
import psycopg

from psycopg import Connection
from config import DB_CONFIG

logger = logging.getLogger(__name__)

def get_db_connection() -> Connection:
    try:
        db = psycopg.connect(**DB_CONFIG)
        return db
    except Exception as e:
        logger.error(f"Failed to connect to database: {e}")
        raise

def execute_query(query, log_success, log_fail, params=None):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query, params)
                conn.commit()
                logger.info(log_success)
    except Exception as e:
        logger.error(f"{log_fail}: {e}")
        raise

def fetch_query(query, params=None):
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query, params)
                result = cur.fetchall()
                logger.info(f"Query {query} executed successfully. Parameters: {params}. Results: {result}")
                return result
    except Exception as e:
        logger.error(f"Failed to execute query: {query}: {e}")
        raise

def init_tables():
    query = """CREATE TABLE IF NOT EXISTS images (
                    id SERIAL PRIMARY KEY,
                    filename TEXT NOT NULL,
                    original_name TEXT NOT NULL,
                    size INTEGER NOT NULL,
                    upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    file_type TEXT NOT NULL
                    );"""

    log_success = "Tables initialized successfully or already exists"
    log_fail = "Failed to initialize tables"

    execute_query(query, log_success, log_fail)

def save_metadata(filename, original_name, size, file_type):
    query = """
    INSERT INTO images (filename, original_name, size, file_type)
    VALUES (%s, %s, %s, %s)
    """

    log_success = "Metadata saved successfully"
    log_fail = "Failed to save metadata"

    execute_query(query, log_success, log_fail, params=(filename, original_name, size, file_type))

def delete_metadata(filename):
    query = """
        DELETE FROM images WHERE filename = %s
    """

    log_success = "Metadata deleted successfully"
    log_fail = "Failed to delete metadata"
    execute_query(query, log_success, log_fail, params=(filename,))

def get_images_metadata(page=1, page_size=5) -> dict:
    offset = (page - 1) * page_size

    query = """
        SELECT * FROM images 
        ORDER BY upload_time DESC 
        LIMIT %s OFFSET %s;
    """

    query_count = """
        SELECT COUNT(*) FROM images
    """

    try:
        raw_items = (fetch_query(query, (page_size, offset)))

        items = []
        for item in raw_items:
            items.append({
                'id': item[0],
                'filename': item[1],
                'original_filename': item[2],
                'size': item[3],
                'date': item[4].strftime('%Y-%m-%d_%H:%M:%S'),
                'type': item[5],
            })

        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(query_count)
                total_items = cur.fetchone()[0]
        total_pages = (total_items + page_size - 1) // page_size

        return {
            'items': items,
            'total_items': total_items,
            'page': page,
            'page_size': page_size,
            'total_pages': total_pages,
        }
    except Exception as e:
        logger.error(f"Failed to fetch paginated images: {e}")
        raise

def get_image_metadata(filename) -> list:
    query = """
        SELECT * FROM images WHERE filename = %s
    """

    result = fetch_query(query, (filename,))
    if not result:
        raise Exception("Image not found")
    return result[0]