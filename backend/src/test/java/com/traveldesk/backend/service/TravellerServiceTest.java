package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.traveller.TravellerRequest;
import com.traveldesk.backend.dto.traveller.TravellerResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.Traveller;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.enums.TravellerGender;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.TravellerRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TravellerServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private TravellerRepository travellerRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private TravellerService travellerService;

    private User customer;
    private Booking booking;

    @BeforeEach
    void setUp() {
        Role role = new Role();
        role.setName(RoleName.CUSTOMER);
        customer = new User();
        customer.setId(12L);
        customer.setEmail("alex@example.com");
        customer.setRole(role);
        customer.setIsActive(true);

        booking = new Booking();
        booking.setId(31L);
        booking.setCustomer(customer);
        booking.setNumberOfTravellers(2);
    }

    @Test
    void addsTravellerToOwnedBookingAndNormalizesTravellerDetails() {
        when(bookingRepository.findByIdForUpdate(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(travellerRepository.countByBooking_Id(31L)).thenReturn(0L);
        when(travellerRepository.save(any(Traveller.class))).thenAnswer(invocation -> {
            Traveller saved = invocation.getArgument(0);
            saved.setId(8L);
            return saved;
        });

        TravellerResponse response = travellerService.addTraveller(
                31L,
                customer.getEmail(),
                false,
                request("  Taylor   Jordan Lee  ")
        );

        assertEquals(8L, response.id());
        assertEquals(31L, response.bookingId());
        assertEquals("Taylor Jordan Lee", response.fullName());
        assertEquals(TravellerGender.OTHER, response.gender());
        assertEquals("P1234567", response.passportNumber());
    }

    @Test
    void rejectsAddingMoreTravellerDetailsThanTheBookingCount() {
        when(bookingRepository.findByIdForUpdate(31L)).thenReturn(Optional.of(booking));
        when(travellerRepository.countByBooking_Id(31L)).thenReturn(2L);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> travellerService.addTraveller(
                        31L,
                        customer.getEmail(),
                        true,
                        request("Taylor Jordan")
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(travellerRepository, never()).save(any(Traveller.class));
    }

    @Test
    void preventsCustomersFromViewingAnotherCustomersBookingTravellers() {
        User otherCustomer = new User();
        otherCustomer.setId(14L);
        otherCustomer.setEmail("other@example.com");
        otherCustomer.setRole(customer.getRole());
        otherCustomer.setIsActive(true);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(otherCustomer.getEmail()))
                .thenReturn(Optional.of(otherCustomer));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> travellerService.listTravellers(
                        31L,
                        otherCustomer.getEmail(),
                        false
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(travellerRepository, never()).findByBooking_Id(31L);
    }

    @Test
    void letsBookingManagersViewTravellerDetailsWithoutCustomerLookup() {
        Traveller traveller = traveller(8L, booking);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(travellerRepository.findByBooking_Id(31L)).thenReturn(List.of(traveller));

        List<TravellerResponse> responses =
                travellerService.listTravellers(31L, "agent@example.com", true);

        assertEquals(1, responses.size());
        assertEquals("Taylor Jordan", responses.get(0).fullName());
        verify(userRepository, never()).findByEmail("agent@example.com");
    }

    @Test
    void updatesOnlyTravellerDetailsAttachedToTheSelectedBooking() {
        Traveller traveller = traveller(8L, booking);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(travellerRepository.findByIdAndBooking_Id(8L, 31L))
                .thenReturn(Optional.of(traveller));
        when(travellerRepository.save(any(Traveller.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TravellerResponse response = travellerService.updateTraveller(
                31L,
                8L,
                customer.getEmail(),
                false,
                request("Morgan Riley")
        );

        assertEquals("Morgan Riley", response.fullName());
        assertEquals(TravellerGender.OTHER, response.gender());
    }

    @Test
    void rejectsUpdatingTravellerFromAnotherBooking() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(travellerRepository.findByIdAndBooking_Id(8L, 31L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> travellerService.updateTraveller(
                        31L,
                        8L,
                        "agent@example.com",
                        true,
                        request("Morgan Riley")
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(travellerRepository, never()).save(any(Traveller.class));
    }

    private TravellerRequest request(String fullName) {
        return new TravellerRequest(
                fullName,
                LocalDate.of(1990, 5, 10),
                TravellerGender.OTHER,
                " P1234567 "
        );
    }

    private Traveller traveller(Long id, Booking ownerBooking) {
        Traveller traveller = new Traveller();
        traveller.setId(id);
        traveller.setBooking(ownerBooking);
        traveller.setFirstName("Taylor");
        traveller.setLastName("Jordan");
        traveller.setDateOfBirth(LocalDate.of(1990, 5, 10));
        traveller.setGender(TravellerGender.OTHER);
        traveller.setPassportNumber("P1234567");
        return traveller;
    }
}
