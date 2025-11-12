"""
Type Hints Examples for Arciteq Backend

This module demonstrates how to add type hints to Python functions
for better code quality, IDE support, and static type checking.

Use these patterns throughout the codebase.

Author: Arciteq Team
Version: 1.0.0
"""

from typing import Dict, List, Optional, Tuple, Any, Union
from datetime import datetime
from flask import Response
from models import User, Project, Organization


# ============================================================================
# BASIC TYPE HINTS
# ============================================================================

def calculate_score(value: float, weight: float) -> float:
    """
    Calculate weighted score

    Args:
        value: Input value (0-1)
        weight: Weight factor (0-1)

    Returns:
        Weighted score
    """
    return value * weight


def format_name(first_name: str, last_name: str) -> str:
    """
    Format full name

    Args:
        first_name: First name
        last_name: Last name

    Returns:
        Formatted full name
    """
    return f"{first_name} {last_name}"


def is_valid_email(email: str) -> bool:
    """
    Validate email format

    Args:
        email: Email address to validate

    Returns:
        True if valid, False otherwise
    """
    import re
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None


# ============================================================================
# OPTIONAL AND UNION TYPES
# ============================================================================

def get_user_by_id(user_id: int) -> Optional[User]:
    """
    Get user by ID

    Args:
        user_id: User ID

    Returns:
        User object if found, None otherwise
    """
    from models import User
    return User.query.get(user_id)


def parse_value(value: Union[str, int, float]) -> float:
    """
    Parse value to float

    Args:
        value: Value as string, int, or float

    Returns:
        Parsed float value
    """
    return float(value)


def find_project(identifier: Union[int, str]) -> Optional[Project]:
    """
    Find project by ID or name

    Args:
        identifier: Project ID (int) or name (str)

    Returns:
        Project object if found, None otherwise
    """
    from models import Project

    if isinstance(identifier, int):
        return Project.query.get(identifier)
    else:
        return Project.query.filter_by(name=identifier).first()


# ============================================================================
# COLLECTION TYPES (List, Dict, Tuple)
# ============================================================================

def calculate_efs_scores(project_data: Dict[str, Any]) -> Dict[str, float]:
    """
    Calculate EFS scores

    Args:
        project_data: Dictionary containing project information

    Returns:
        Dictionary with score breakdowns
    """
    return {
        'financial': 0.85,
        'capacity': 0.72,
        'geographic': 0.90,
        'feasibility': 0.88,
        'historical': 0.65
    }


def get_all_projects() -> List[Project]:
    """
    Get all projects

    Returns:
        List of Project objects
    """
    from models import Project
    return Project.query.all()


def get_paginated_results(page: int, per_page: int) -> Tuple[List[Dict], int, Dict]:
    """
    Get paginated results

    Args:
        page: Page number
        per_page: Items per page

    Returns:
        Tuple of (items, total_count, metadata)
    """
    items = [{'id': 1, 'name': 'Item 1'}]
    total = 1
    metadata = {'page': page, 'per_page': per_page, 'total': total}

    return items, total, metadata


# ============================================================================
# COMPLEX TYPE HINTS
# ============================================================================

def validate_project_data(data: Dict[str, Any]) -> Tuple[bool, Optional[str], Optional[Dict[str, List[str]]]]:
    """
    Validate project data

    Args:
        data: Project data dictionary

    Returns:
        Tuple of (is_valid, error_message, validation_errors)
    """
    if not data.get('name'):
        return False, 'Name is required', {'name': ['This field is required']}

    return True, None, None


def process_batch_import(
    data: List[Dict[str, Any]],
    organization_id: int,
    user_id: int,
    validate: bool = True
) -> Dict[str, Any]:
    """
    Process batch import

    Args:
        data: List of dictionaries with import data
        organization_id: Organization ID
        user_id: User ID performing import
        validate: Whether to validate data before import

    Returns:
        Dictionary with import results
    """
    return {
        'success': True,
        'imported': len(data),
        'errors': []
    }


# ============================================================================
# CLASS METHOD TYPE HINTS
# ============================================================================

class ProjectService:
    """Project service with type hints"""

    def __init__(self, organization_id: int):
        self.organization_id: int = organization_id

    def create_project(
        self,
        name: str,
        location: str,
        user_id: int,
        **kwargs: Any
    ) -> Project:
        """
        Create a new project

        Args:
            name: Project name
            location: Project location
            user_id: User creating the project
            **kwargs: Additional project attributes

        Returns:
            Created Project object
        """
        from models import Project, db

        project = Project(
            name=name,
            location=location,
            organization_id=self.organization_id,
            user_id=user_id,
            **kwargs
        )

        db.session.add(project)
        db.session.commit()

        return project

    def get_projects(
        self,
        limit: int = 50,
        offset: int = 0,
        filters: Optional[Dict[str, Any]] = None
    ) -> List[Project]:
        """
        Get projects with filtering

        Args:
            limit: Maximum number of projects to return
            offset: Number of projects to skip
            filters: Optional filters to apply

        Returns:
            List of Project objects
        """
        from models import Project

        query = Project.query.filter_by(organization_id=self.organization_id)

        if filters:
            if 'state' in filters:
                query = query.filter_by(state=filters['state'])

        return query.limit(limit).offset(offset).all()

    def calculate_metrics(self, project_id: int) -> Optional[Dict[str, float]]:
        """
        Calculate project metrics

        Args:
            project_id: Project ID

        Returns:
            Dictionary of metrics or None if project not found
        """
        project = Project.query.get(project_id)

        if not project:
            return None

        return {
            'efs_score': 0.85,
            'cve_score': 0.78,
            'bias_score': 0.12
        }


# ============================================================================
# ASYNC TYPE HINTS (for future async support)
# ============================================================================

from typing import Awaitable

async def fetch_external_data(url: str, timeout: int = 30) -> Dict[str, Any]:
    """
    Fetch data from external API (async)

    Args:
        url: API endpoint URL
        timeout: Request timeout in seconds

    Returns:
        Response data as dictionary
    """
    # Placeholder for async implementation
    return {'data': 'mock'}


def process_async_task(task_id: int) -> Awaitable[Dict[str, Any]]:
    """
    Process task asynchronously

    Args:
        task_id: Task ID

    Returns:
        Awaitable that resolves to task result
    """
    async def _process():
        return {'task_id': task_id, 'status': 'completed'}

    return _process()


# ============================================================================
# TYPE ALIASES (for complex types)
# ============================================================================

# Define custom type aliases for better readability
ProjectData = Dict[str, Any]
ValidationResult = Tuple[bool, Optional[str], Optional[Dict[str, List[str]]]]
PaginationResult = Tuple[List[Dict], int, Dict[str, Any]]
ScoreBreakdown = Dict[str, float]

def analyze_project(data: ProjectData) -> ScoreBreakdown:
    """
    Analyze project using type aliases

    Args:
        data: Project data

    Returns:
        Score breakdown
    """
    return {
        'financial': 0.85,
        'capacity': 0.72
    }


# ============================================================================
# GENERIC TYPES (advanced)
# ============================================================================

from typing import TypeVar, Generic

T = TypeVar('T')

class APIResponse(Generic[T]):
    """Generic API response wrapper"""

    def __init__(self, data: T, status: int = 200, message: str = 'Success'):
        self.data: T = data
        self.status: int = status
        self.message: str = message

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        return {
            'data': self.data,
            'status': self.status,
            'message': self.message
        }


def create_response(data: T, status: int = 200) -> APIResponse[T]:
    """
    Create API response with generic type

    Args:
        data: Response data of any type
        status: HTTP status code

    Returns:
        APIResponse with typed data
    """
    return APIResponse(data, status)


# ============================================================================
# USAGE EXAMPLES
# ============================================================================

if __name__ == '__main__':
    # Example usage showing type checking benefits

    # Type checker will catch type errors
    score: float = calculate_score(0.85, 0.30)  # ✓ Correct
    # score = calculate_score("0.85", 0.30)  # ✗ Type error

    # Optional types
    user: Optional[User] = get_user_by_id(1)
    if user:
        print(f"Found user: {user.email}")

    # List types
    projects: List[Project] = get_all_projects()
    for project in projects:
        print(project.name)

    # Dict types
    scores: Dict[str, float] = calculate_efs_scores({'name': 'Test'})

    # Tuple unpacking with types
    items, total, metadata = get_paginated_results(1, 50)

    print("Type hints examples completed successfully!")
