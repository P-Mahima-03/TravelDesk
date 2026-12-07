CREATE TABLE itinerary_entries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_id BIGINT NOT NULL,
    day_number INT NOT NULL,
    activity_title VARCHAR(200) NOT NULL,
    description TEXT,
    location VARCHAR(200),
    scheduled_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_itinerary_entries_booking
        FOREIGN KEY (booking_id) REFERENCES bookings(id),
    CONSTRAINT chk_itinerary_entries_day_number CHECK (day_number > 0),
    CONSTRAINT chk_itinerary_entries_time_range CHECK (
        (start_time IS NULL AND end_time IS NULL)
        OR (start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
    )
);

CREATE INDEX idx_itinerary_entries_booking_day
    ON itinerary_entries (booking_id, day_number, start_time);
