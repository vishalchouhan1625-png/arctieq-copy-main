"""
Database Utilities for Arciteq Backend

Provides:
- Pagination helpers
- Eager loading utilities
- Query optimization
- Performance monitoring

Author: Arciteq Team
Version: 1.0.0
"""

from typing import Dict, Any, List, Optional
from flask import request
from sqlalchemy.orm import joinedload, selectinload
from config import DatabaseConfig
from logging_config import performance_logger
import time


class Pagination:
    """Pagination helper class"""

    def __init__(self, page: int = 1, per_page: int = None):
        """
        Initialize pagination

        Args:
            page: Page number (1-indexed)
            per_page: Items per page
        """
        self.page = max(1, page)
        self.per_page = min(
            per_page or DatabaseConfig.PAGE_SIZE_DEFAULT,
            DatabaseConfig.PAGE_SIZE_MAX
        )

    @property
    def offset(self) -> int:
        """Calculate offset for database query"""
        return (self.page - 1) * self.per_page

    @property
    def limit(self) -> int:
        """Get limit for database query"""
        return self.per_page

    @classmethod
    def from_request(cls, default_per_page: int = None) -> 'Pagination':
        """
        Create Pagination from request args

        Args:
            default_per_page: Default items per page

        Returns:
            Pagination instance
        """
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', default_per_page, type=int)
        return cls(page=page, per_page=per_page)

    def paginate_query(self, query):
        """
        Apply pagination to a query

        Args:
            query: SQLAlchemy query

        Returns:
            Tuple of (items, total_count, pagination_metadata)
        """
        start_time = time.time()

        # Get total count
        total = query.count()

        # Get paginated items
        items = query.offset(self.offset).limit(self.limit).all()

        duration_ms = int((time.time() - start_time) * 1000)
        performance_logger.log_query('paginated query', duration_ms)

        # Calculate pagination metadata
        total_pages = (total + self.per_page - 1) // self.per_page
        has_prev = self.page > 1
        has_next = self.page < total_pages

        metadata = {
            'page': self.page,
            'per_page': self.per_page,
            'total': total,
            'total_pages': total_pages,
            'has_prev': has_prev,
            'has_next': has_next
        }

        return items, total, metadata

    @staticmethod
    def format_response(items: List, metadata: Dict) -> Dict[str, Any]:
        """
        Format paginated response

        Args:
            items: List of items
            metadata: Pagination metadata

        Returns:
            Formatted response dictionary
        """
        return {
            'items': [item.to_dict() if hasattr(item, 'to_dict') else item for item in items],
            'pagination': metadata
        }


class QueryOptimizer:
    """Query optimization utilities"""

    @staticmethod
    def eager_load_projects(query):
        """
        Eagerly load project relationships to avoid N+1 queries

        Args:
            query: SQLAlchemy query for Projects

        Returns:
            Optimized query
        """
        return query.options(
            joinedload('analyses'),
            joinedload('organization'),
            joinedload('user')
        )

    @staticmethod
    def eager_load_users(query):
        """
        Eagerly load user relationships

        Args:
            query: SQLAlchemy query for Users

        Returns:
            Optimized query
        """
        return query.options(
            selectinload('roles').joinedload('role'),
            selectinload('api_keys'),
            selectinload('organization_memberships').joinedload('organization')
        )

    @staticmethod
    def eager_load_organizations(query):
        """
        Eagerly load organization relationships

        Args:
            query: SQLAlchemy query for Organizations

        Returns:
            Optimized query
        """
        return query.options(
            selectinload('members').joinedload('user'),
            selectinload('projects')
        )

    @staticmethod
    def eager_load_webhooks(query):
        """
        Eagerly load webhook relationships

        Args:
            query: SQLAlchemy query for Webhooks

        Returns:
            Optimized query
        """
        return query.options(
            selectinload('logs').limit(10)  # Load only recent 10 logs
        )


class DatabasePerformance:
    """Database performance monitoring"""

    @staticmethod
    def log_slow_query(query_str: str, duration_ms: int, threshold_ms: int = 1000):
        """
        Log slow queries for analysis

        Args:
            query_str: SQL query string
            duration_ms: Query duration in milliseconds
            threshold_ms: Threshold for slow query (default 1000ms)
        """
        if duration_ms > threshold_ms:
            performance_logger.log_query(query_str, duration_ms)

    @staticmethod
    def analyze_query_plan(query):
        """
        Analyze query execution plan (PostgreSQL)

        Args:
            query: SQLAlchemy query

        Returns:
            Query execution plan
        """
        from sqlalchemy import text

        try:
            # Get the compiled query
            compiled = query.statement.compile(compile_kwargs={"literal_binds": True})

            # Execute EXPLAIN
            explain_query = text(f"EXPLAIN ANALYZE {compiled}")
            result = query.session.execute(explain_query)

            return [row[0] for row in result]
        except Exception as e:
            performance_logger.logger.error(f"Failed to analyze query plan: {str(e)}")
            return None


class BulkOperations:
    """Utilities for bulk database operations"""

    @staticmethod
    def bulk_insert(session, model, data_list: List[Dict], batch_size: int = 1000):
        """
        Bulk insert records efficiently

        Args:
            session: SQLAlchemy session
            model: SQLAlchemy model class
            data_list: List of dictionaries with record data
            batch_size: Number of records per batch

        Returns:
            Number of records inserted
        """
        start_time = time.time()
        total_inserted = 0

        try:
            for i in range(0, len(data_list), batch_size):
                batch = data_list[i:i + batch_size]
                session.bulk_insert_mappings(model, batch)
                session.commit()
                total_inserted += len(batch)

            duration_ms = int((time.time() - start_time) * 1000)
            performance_logger.logger.info(
                f'Bulk insert: {total_inserted} {model.__name__} records in {duration_ms}ms'
            )

            return total_inserted

        except Exception as e:
            session.rollback()
            performance_logger.logger.error(f'Bulk insert failed: {str(e)}')
            raise

    @staticmethod
    def bulk_update(session, model, data_list: List[Dict], batch_size: int = 1000):
        """
        Bulk update records efficiently

        Args:
            session: SQLAlchemy session
            model: SQLAlchemy model class
            data_list: List of dictionaries with record data (must include id)
            batch_size: Number of records per batch

        Returns:
            Number of records updated
        """
        start_time = time.time()
        total_updated = 0

        try:
            for i in range(0, len(data_list), batch_size):
                batch = data_list[i:i + batch_size]
                session.bulk_update_mappings(model, batch)
                session.commit()
                total_updated += len(batch)

            duration_ms = int((time.time() - start_time) * 1000)
            performance_logger.logger.info(
                f'Bulk update: {total_updated} {model.__name__} records in {duration_ms}ms'
            )

            return total_updated

        except Exception as e:
            session.rollback()
            performance_logger.logger.error(f'Bulk update failed: {str(e)}')
            raise


def paginate_and_respond(query, to_dict_func=None):
    """
    Helper function to paginate a query and return formatted response

    Args:
        query: SQLAlchemy query
        to_dict_func: Optional custom function to convert items to dict

    Returns:
        Tuple of (response_dict, http_status_code)
    """
    pagination = Pagination.from_request()
    items, total, metadata = pagination.paginate_query(query)

    if to_dict_func:
        items_dict = [to_dict_func(item) for item in items]
    else:
        items_dict = [item.to_dict() if hasattr(item, 'to_dict') else item for item in items]

    response = {
        'items': items_dict,
        'pagination': metadata
    }

    return response, 200


def optimize_project_query(query):
    """
    Optimize project queries with eager loading

    Args:
        query: Project query

    Returns:
        Optimized query
    """
    return QueryOptimizer.eager_load_projects(query)


def optimize_user_query(query):
    """
    Optimize user queries with eager loading

    Args:
        query: User query

    Returns:
        Optimized query
    """
    return QueryOptimizer.eager_load_users(query)


def optimize_organization_query(query):
    """
    Optimize organization queries with eager loading

    Args:
        query: Organization query

    Returns:
        Optimized query
    """
    return QueryOptimizer.eager_load_organizations(query)
