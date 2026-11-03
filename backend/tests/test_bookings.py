from datetime import time

from app.bookings.service import intervals_overlap


def test_intervals_overlap_when_bookings_intersect():
    assert intervals_overlap(time(10), time(11), time(10, 30), time(11, 30))


def test_intervals_do_not_overlap_at_boundary():
    assert not intervals_overlap(time(10), time(11), time(11), time(12))
