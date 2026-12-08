package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.traveller.TravellerRequest;
import com.traveldesk.backend.dto.traveller.TravellerResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Traveller;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.TravellerRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class TravellerService {

    private final BookingRepository bookingRepository;
    private final TravellerRepository travellerRepository;
    private final UserRepository userRepository;

    public TravellerService(
            BookingRepository bookingRepository,
            TravellerRepository travellerRepository,
            UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.travellerRepository = travellerRepository;
        this.userRepository = userRepository;
    }

    public List<TravellerResponse> listTravellers(
            Long bookingId,
            String email,
            boolean bookingManager) {
        findAccessibleBooking(bookingId, email, bookingManager, false);
        return travellerRepository.findByBooking_Id(bookingId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public TravellerResponse addTraveller(
            Long bookingId,
            String email,
            boolean bookingManager,
            TravellerRequest request) {
        Booking booking = findAccessibleBooking(bookingId, email, bookingManager, true);
        if (travellerRepository.countByBooking_Id(bookingId)
                >= booking.getNumberOfTravellers()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Traveller details cannot exceed the booking traveller count"
            );
        }

        Traveller traveller = new Traveller();
        traveller.setBooking(booking);
        applyRequest(traveller, request);
        return toResponse(travellerRepository.save(traveller));
    }

    @Transactional
    public TravellerResponse updateTraveller(
            Long bookingId,
            Long travellerId,
            String email,
            boolean bookingManager,
            TravellerRequest request) {
        findAccessibleBooking(bookingId, email, bookingManager, false);
        Traveller traveller = travellerRepository
                .findByIdAndBooking_Id(travellerId, bookingId)
                .orElseThrow(() -> travellerNotFound(travellerId));
        applyRequest(traveller, request);
        return toResponse(travellerRepository.save(traveller));
    }

    private Booking findAccessibleBooking(
            Long bookingId,
            String email,
            boolean bookingManager,
            boolean lockForTravellerCreation) {
        Booking booking = (lockForTravellerCreation
                ? bookingRepository.findByIdForUpdate(bookingId)
                : bookingRepository.findWithDetailsById(bookingId))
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

    private void applyRequest(Traveller traveller, TravellerRequest request) {
        String normalizedName = request.fullName().trim().replaceAll("\\s+", " ");
        int separator = normalizedName.indexOf(' ');
        String firstName = separator < 0
                ? normalizedName
                : normalizedName.substring(0, separator);
        String lastName = separator < 0
                ? ""
                : normalizedName.substring(separator + 1);
        if (firstName.length() > 100 || lastName.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "First and last names must each be at most 100 characters"
            );
        }

        traveller.setFirstName(firstName);
        traveller.setLastName(lastName);
        traveller.setDateOfBirth(request.dateOfBirth());
        traveller.setGender(request.gender());
        String passportNumber = request.passportNumber();
        traveller.setPassportNumber(
                passportNumber == null || passportNumber.isBlank()
                        ? null
                        : passportNumber.trim()
        );
    }

    private TravellerResponse toResponse(Traveller traveller) {
        String lastName = traveller.getLastName();
        String fullName = lastName == null || lastName.isBlank()
                ? traveller.getFirstName()
                : traveller.getFirstName() + " " + lastName;
        return new TravellerResponse(
                traveller.getId(),
                traveller.getBooking().getId(),
                fullName,
                traveller.getDateOfBirth(),
                traveller.getGender(),
                traveller.getPassportNumber(),
                traveller.getCreatedAt()
        );
    }

    private ResponseStatusException bookingNotFound(Long bookingId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Booking not found: " + bookingId
        );
    }

    private ResponseStatusException travellerNotFound(Long travellerId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Traveller not found: " + travellerId
        );
    }
}
