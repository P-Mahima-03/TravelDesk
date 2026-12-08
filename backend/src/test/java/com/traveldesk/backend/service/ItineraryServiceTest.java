package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.itinerary.ItineraryEntryRequest;
import com.traveldesk.backend.dto.itinerary.ItineraryEntryResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.TravelPackage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.ItineraryEntryRepository;
import com.traveldesk.backend.repository.UserRepository;
import com.traveldesk.backend.entity.ItineraryEntry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ItineraryServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private ItineraryEntryRepository itineraryEntryRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ItineraryService itineraryService;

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

        TravelPackage travelPackage = new TravelPackage();
        travelPackage.setDurationDays(4);
        booking = new Booking();
        booking.setId(31L);
        booking.setCustomer(customer);
        booking.setTravelPackage(travelPackage);
        booking.setTravelDate(LocalDate.of(2027, 5, 10));
    }

    @Test
    void createsAnEntryForTheAuthenticatedCustomersBooking() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(itineraryEntryRepository.save(any(ItineraryEntry.class)))
                .thenAnswer(invocation -> {
                    ItineraryEntry saved = invocation.getArgument(0);
                    saved.setId(8L);
                    return saved;
                });

        ItineraryEntryResponse response = itineraryService.createEntry(
                31L,
                customer.getEmail(),
                false,
                request(2, LocalDate.of(2027, 5, 11), "  Museum Visit  ",
                        LocalTime.of(9, 0), LocalTime.of(10, 30))
        );

        assertEquals(8L, response.id());
        assertEquals(31L, response.bookingId());
        assertEquals(2, response.dayNumber());
        assertEquals("Museum Visit", response.activityTitle());
        assertEquals("Kyoto Museum", response.location());
        assertEquals(LocalDate.of(2027, 5, 11), response.scheduledDate());
        assertEquals(LocalTime.of(9, 0), response.startTime());
        assertEquals(LocalTime.of(10, 30), response.endTime());
    }

    @Test
    void rejectsDayNumbersOutsidePackageDurationAndInconsistentDates() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));

        ResponseStatusException durationException = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.createEntry(
                        31L,
                        "agent@example.com",
                        true,
                        request(5, LocalDate.of(2027, 5, 14), "Activity", null, null)
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, durationException.getStatusCode());

        ResponseStatusException dateException = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.createEntry(
                        31L,
                        "agent@example.com",
                        true,
                        request(2, LocalDate.of(2027, 5, 10), "Activity", null, null)
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, dateException.getStatusCode());
        verify(itineraryEntryRepository, never()).save(any(ItineraryEntry.class));
    }

    @Test
    void rejectsIncompleteOrInvalidTimeRanges() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));

        ResponseStatusException incompleteRange = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.createEntry(
                        31L,
                        "agent@example.com",
                        true,
                        request(1, booking.getTravelDate(), "Activity",
                                LocalTime.of(9, 0), null)
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, incompleteRange.getStatusCode());

        ResponseStatusException reversedRange = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.createEntry(
                        31L,
                        "agent@example.com",
                        true,
                        request(1, booking.getTravelDate(), "Activity",
                                LocalTime.of(10, 0), LocalTime.of(9, 0))
                )
        );
        assertEquals(HttpStatus.BAD_REQUEST, reversedRange.getStatusCode());
        verify(itineraryEntryRepository, never()).save(any(ItineraryEntry.class));
    }

    @Test
    void preventsCustomersFromAccessingAnotherCustomersBooking() {
        User otherCustomer = new User();
        otherCustomer.setId(15L);
        otherCustomer.setEmail("other@example.com");
        otherCustomer.setRole(customer.getRole());
        otherCustomer.setIsActive(true);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(otherCustomer.getEmail()))
                .thenReturn(Optional.of(otherCustomer));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.listEntries(
                        31L,
                        otherCustomer.getEmail(),
                        false
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(itineraryEntryRepository, never())
                .findByBooking_IdOrderByDayNumberAscStartTimeAscIdAsc(31L);
    }

    @Test
    void updatesAndDeletesOnlyEntriesAttachedToTheSelectedBooking() {
        ItineraryEntry entry = entry(8L, booking);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(itineraryEntryRepository.findByIdAndBooking_Id(8L, 31L))
                .thenReturn(Optional.of(entry));
        when(itineraryEntryRepository.save(any(ItineraryEntry.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ItineraryEntryResponse updated = itineraryService.updateEntry(
                31L,
                8L,
                customer.getEmail(),
                false,
                request(3, LocalDate.of(2027, 5, 12), "Updated Visit", null, null)
        );

        assertEquals(3, updated.dayNumber());
        assertEquals("Updated Visit", updated.activityTitle());

        itineraryService.deleteEntry(31L, 8L, customer.getEmail(), false);
        verify(itineraryEntryRepository).delete(entry);
    }

    @Test
    void letsManagersListAllEntriesWithoutCustomerLookup() {
        ItineraryEntry entry = entry(8L, booking);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(itineraryEntryRepository
                .findByBooking_IdOrderByDayNumberAscStartTimeAscIdAsc(31L))
                .thenReturn(List.of(entry));

        List<ItineraryEntryResponse> responses =
                itineraryService.listEntries(31L, "agent@example.com", true);

        assertEquals(1, responses.size());
        assertEquals("Museum Visit", responses.get(0).activityTitle());
        verify(userRepository, never()).findByEmail("agent@example.com");
    }

    @Test
    void rejectsUpdatingAnEntryFromAnotherBooking() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(itineraryEntryRepository.findByIdAndBooking_Id(8L, 31L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> itineraryService.updateEntry(
                        31L,
                        8L,
                        "agent@example.com",
                        true,
                        request(1, booking.getTravelDate(), "Activity", null, null)
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    private ItineraryEntryRequest request(
            int day,
            LocalDate scheduledDate,
            String title,
            LocalTime startTime,
            LocalTime endTime) {
        return new ItineraryEntryRequest(
                day,
                title,
                "  Visit highlights  ",
                "  Kyoto Museum  ",
                scheduledDate,
                startTime,
                endTime
        );
    }

    private ItineraryEntry entry(Long id, Booking ownerBooking) {
        ItineraryEntry entry = new ItineraryEntry();
        entry.setId(id);
        entry.setBooking(ownerBooking);
        entry.setDayNumber(1);
        entry.setActivityTitle("Museum Visit");
        entry.setDescription("Visit highlights");
        entry.setLocation("Kyoto Museum");
        entry.setScheduledDate(ownerBooking.getTravelDate());
        return entry;
    }
}
