package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.itinerary.ItineraryEntryRequest;
import com.traveldesk.backend.dto.itinerary.ItineraryEntryResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.ItineraryEntry;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.ItineraryEntryRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ItineraryService {

    private final BookingRepository bookingRepository;
    private final ItineraryEntryRepository itineraryEntryRepository;
    private final UserRepository userRepository;

    public ItineraryService(
            BookingRepository bookingRepository,
            ItineraryEntryRepository itineraryEntryRepository,
            UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.itineraryEntryRepository = itineraryEntryRepository;
        this.userRepository = userRepository;
    }

    public List<ItineraryEntryResponse> listEntries(
            Long bookingId,
            String email,
            boolean bookingManager) {
        findAccessibleBooking(bookingId, email, bookingManager);
        return itineraryEntryRepository
                .findByBooking_IdOrderByDayNumberAscStartTimeAscIdAsc(bookingId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ItineraryEntryResponse createEntry(
            Long bookingId,
            String email,
            boolean bookingManager,
            ItineraryEntryRequest request) {
        Booking booking = findAccessibleBooking(bookingId, email, bookingManager);
        validateEntry(booking, request);

        ItineraryEntry entry = new ItineraryEntry();
        entry.setBooking(booking);
        applyRequest(entry, request);
        return toResponse(itineraryEntryRepository.save(entry));
    }

    @Transactional
    public ItineraryEntryResponse updateEntry(
            Long bookingId,
            Long entryId,
            String email,
            boolean bookingManager,
            ItineraryEntryRequest request) {
        Booking booking = findAccessibleBooking(bookingId, email, bookingManager);
        ItineraryEntry entry = itineraryEntryRepository
                .findByIdAndBooking_Id(entryId, bookingId)
                .orElseThrow(() -> itineraryEntryNotFound(entryId));
        validateEntry(booking, request);
        applyRequest(entry, request);
        return toResponse(itineraryEntryRepository.save(entry));
    }

    @Transactional
    public void deleteEntry(
            Long bookingId,
            Long entryId,
            String email,
            boolean bookingManager) {
        findAccessibleBooking(bookingId, email, bookingManager);
        ItineraryEntry entry = itineraryEntryRepository
                .findByIdAndBooking_Id(entryId, bookingId)
                .orElseThrow(() -> itineraryEntryNotFound(entryId));
        itineraryEntryRepository.delete(entry);
    }

    private Booking findAccessibleBooking(
            Long bookingId,
            String email,
            boolean bookingManager) {
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> bookingNotFound(bookingId));
        if (bookingManager) {
            return booking;
        }

        User customer = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer profile not found"
                ));
        if (customer.getRole().getName() != RoleName.CUSTOMER
                || !Boolean.TRUE.equals(customer.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "An active customer account is required"
            );
        }
        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw bookingNotFound(bookingId);
        }
        return booking;
    }

    private void validateEntry(Booking booking, ItineraryEntryRequest request) {
        if (request.dayNumber() == null || request.dayNumber() < 1) {
            throw badRequest("Day number must be positive");
        }
        if (request.activityTitle() == null || request.activityTitle().isBlank()) {
            throw badRequest("Activity title is required");
        }
        if (request.scheduledDate() == null) {
            throw badRequest("Scheduled date is required");
        }

        Integer durationDays = booking.getTravelPackage().getDurationDays();
        if (durationDays == null || request.dayNumber() > durationDays) {
            throw badRequest("Day number must be within the package duration");
        }

        LocalDate expectedDate = booking.getTravelDate()
                .plusDays(request.dayNumber() - 1L);
        if (!request.scheduledDate().equals(expectedDate)) {
            throw badRequest(
                    "Scheduled date must match the booking travel date and day number"
            );
        }

        boolean hasStartTime = request.startTime() != null;
        boolean hasEndTime = request.endTime() != null;
        if (hasStartTime != hasEndTime) {
            throw badRequest("Start time and end time must be provided together");
        }
        if (hasStartTime && !request.endTime().isAfter(request.startTime())) {
            throw badRequest("End time must be later than start time");
        }
    }

    private void applyRequest(
            ItineraryEntry entry,
            ItineraryEntryRequest request) {
        entry.setDayNumber(request.dayNumber());
        entry.setActivityTitle(request.activityTitle().trim());
        entry.setDescription(normalizeOptionalText(request.description()));
        entry.setLocation(normalizeOptionalText(request.location()));
        entry.setScheduledDate(request.scheduledDate());
        entry.setStartTime(request.startTime());
        entry.setEndTime(request.endTime());
    }

    private String normalizeOptionalText(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ItineraryEntryResponse toResponse(ItineraryEntry entry) {
        return new ItineraryEntryResponse(
                entry.getId(),
                entry.getBooking().getId(),
                entry.getDayNumber(),
                entry.getActivityTitle(),
                entry.getDescription(),
                entry.getLocation(),
                entry.getScheduledDate(),
                entry.getStartTime(),
                entry.getEndTime(),
                entry.getCreatedAt(),
                entry.getUpdatedAt()
        );
    }

    private ResponseStatusException bookingNotFound(Long bookingId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Booking not found: " + bookingId
        );
    }

    private ResponseStatusException itineraryEntryNotFound(Long entryId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Itinerary entry not found: " + entryId
        );
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
