CREATE TABLE reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,
    package_id BIGINT NOT NULL,
    rating INT NOT NULL,
    review_title VARCHAR(120) NOT NULL,
    review_comment VARCHAR(2000) NOT NULL,
    review_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_reviews_booking_id UNIQUE (booking_id),
    CONSTRAINT fk_reviews_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
    CONSTRAINT fk_reviews_customer FOREIGN KEY (customer_id) REFERENCES users(id),
    CONSTRAINT fk_reviews_package FOREIGN KEY (package_id) REFERENCES travel_packages(id),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_status CHECK (
        review_status IN ('PENDING', 'APPROVED', 'REJECTED')
    )
);

CREATE INDEX idx_reviews_status_created_at
    ON reviews(review_status, created_at);
CREATE INDEX idx_reviews_package_rating_status
    ON reviews(package_id, rating, review_status);
CREATE INDEX idx_reviews_customer_created_at
    ON reviews(customer_id, created_at);
