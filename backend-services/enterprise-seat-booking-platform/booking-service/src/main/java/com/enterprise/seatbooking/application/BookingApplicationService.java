package com.enterprise.seatbooking.application;

import com.enterprise.seatbooking.api.CreateBookingRequest;
import com.enterprise.seatbooking.domain.Booking;
import com.enterprise.seatbooking.infrastructure.BookingRepository;
import com.enterprise.seatbooking.infrastructure.SeatInventoryRepository;
import com.enterprise.seatbooking.infrastructure.SeatReservationRepository;
import com.enterprise.seatbooking.domain.BookingStatus;
import com.enterprise.seatbooking.domain.SeatInventory;
import com.enterprise.seatbooking.api.ModifyBookingRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.UUID;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class BookingApplicationService {
    private final BookingRepository repository;
    private final SeatInventoryRepository inventory;
    private final SeatReservationRepository reservations;
    private final AdminSeatClient adminSeats;
    private final Clock clock;

    public BookingApplicationService(BookingRepository repository, SeatInventoryRepository inventory,
                                     SeatReservationRepository reservations, AdminSeatClient adminSeats, Clock clock) {
        this.repository = repository;
        this.inventory = inventory;
        this.reservations = reservations;
        this.adminSeats = adminSeats;
        this.clock = clock;
    }

    @Transactional
    public synchronized Booking submit(CreateBookingRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank() || idempotencyKey.length() > 128)
            throw new IllegalArgumentException("Idempotency-Key must contain 1 to 128 characters");
        return repository.findByEmployeeIdAndIdempotencyKey(request.employeeId(), idempotencyKey)
                .orElseGet(() -> save(request, idempotencyKey));
    }

    private Booking save(CreateBookingRequest r, String key) {
        validateDate(r.bookingDate());
        if (repository.countActive(r.employeeId(), r.bookingDate(), null) > 0)
            throw new BookingConflictException("You already have a booking for " + r.bookingDate() + ". Modify or cancel it before selecting another seat for the same day.");
        var seat = requireEligibleSeat(r.employeeId(), r.projectId(), r.bookingDate(), r.slot(), r.preferredSeatId());
        if (!seat.facilityId().toString().equals(r.siteId()))
            throw new IllegalArgumentException("Selected seat does not belong to the requested facility");
        SeatInventory local = inventory.findById(seat.id()).orElseGet(() -> SeatInventory.active(seat.id(), seat.seatCode(), seat.facilityId().toString(), r.projectId()));
        local.refresh(seat.seatCode(), seat.facilityId().toString(), r.projectId());
        inventory.save(local);
        try {
            return repository.saveAndFlush(Booking.received(r.employeeId(), r.projectId(), r.siteId(), r.bookingDate(), r.slot().name(), r.preferredSeatId(), key, clock.instant()));
        } catch (DataIntegrityViolationException race) {
            return repository.findByEmployeeIdAndIdempotencyKey(r.employeeId(), key).orElseThrow(() -> race);
        }
    }

    @Transactional(readOnly = true)
    public Booking get(UUID id) {
        return repository.findById(id).orElseThrow(() -> new BookingNotFoundException(id));
    }

    @Transactional(readOnly = true)
    public List<Booking> employeeBookings(String employeeId) {
        return repository.findByEmployeeIdOrderByCreatedAtDesc(employeeId);
    }

    @Transactional(readOnly = true)
    public com.enterprise.seatbooking.api.BookingOverviewResponse overview(LocalDate date) {
        validateDate(date);
        List<Booking> bookings = repository.findByBookingDate(date);
        Map<String, List<Booking>> byProject = bookings.stream()
                .collect(java.util.stream.Collectors.groupingBy(Booking::getProjectId, LinkedHashMap::new,
                        java.util.stream.Collectors.toList()));
        var projects = byProject.entrySet().stream().map(entry ->
                new com.enterprise.seatbooking.api.BookingOverviewResponse.ProjectBookingSummary(
                        entry.getKey(), entry.getValue().size(),
                        count(entry.getValue(), BookingStatus.CONFIRMED),
                        countPending(entry.getValue()),
                        count(entry.getValue(), BookingStatus.CANCELLED),
                        countRejected(entry.getValue()))).toList();
        var recent = repository.findTop10ByOrderByCreatedAtDesc().stream().map(booking ->
                new com.enterprise.seatbooking.api.BookingOverviewResponse.RecentBooking(
                        booking.getId(), booking.getEmployeeId(), booking.getProjectId(), booking.getSiteId(),
                        booking.getStatus().name(), booking.getSeatNumber(), booking.getBookingDate(),
                        booking.getSlot(), booking.getCreatedAt())).toList();
        return new com.enterprise.seatbooking.api.BookingOverviewResponse(
                date, bookings.size(), count(bookings, BookingStatus.CONFIRMED), countPending(bookings),
                count(bookings, BookingStatus.CANCELLED), countRejected(bookings), projects, recent);
    }

    private long count(List<Booking> bookings, BookingStatus status) {
        return bookings.stream().filter(booking -> booking.getStatus() == status).count();
    }

    private long countPending(List<Booking> bookings) {
        return bookings.stream().filter(booking -> booking.getStatus() == BookingStatus.RECEIVED
                || booking.getStatus() == BookingStatus.PROCESSING).count();
    }

    private long countRejected(List<Booking> bookings) {
        return bookings.stream().filter(booking -> booking.getStatus() == BookingStatus.REJECTED
                || booking.getStatus() == BookingStatus.FAILED
                || booking.getStatus() == BookingStatus.EXPIRED).count();
    }

    @Transactional
    public synchronized Booking modify(UUID id, ModifyBookingRequest request) {
        validateDate(request.bookingDate());
        Booking booking = repository.lockById(id).orElseThrow(() -> new BookingNotFoundException(id));
        if (!booking.getEmployeeId().equalsIgnoreCase(request.employeeId()))
            throw new IllegalArgumentException("Booking does not belong to employee");
        if (booking.getStatus() == BookingStatus.PROCESSING)
            throw new BookingConflictException("Booking is currently processing; retry shortly");
        if (booking.getStatus() == BookingStatus.CANCELLED)
            throw new BookingConflictException("Cancelled booking cannot be modified");
        if (repository.countActive(request.employeeId(), request.bookingDate(), id) > 0)
            throw new BookingConflictException("You already have another booking for " + request.bookingDate() + ".");
        var seat = requireEligibleSeat(request.employeeId(), request.projectId(), request.bookingDate(), request.slot(), request.preferredSeatId());
        if (!seat.facilityId().toString().equals(request.siteId()))
            throw new IllegalArgumentException("Selected seat does not belong to the requested facility");
        SeatInventory local = inventory.findById(seat.id()).orElseGet(() -> SeatInventory.active(seat.id(), seat.seatCode(), seat.facilityId().toString(), request.projectId()));
        local.refresh(seat.seatCode(), seat.facilityId().toString(), request.projectId());
        inventory.save(local);
        reservations.release(id);
        booking.modify(request.siteId(), request.bookingDate(), request.slot().name(), request.preferredSeatId(), clock.instant());
        return booking;
    }

    @Transactional
    public Booking cancel(UUID id, String employeeId) {
        Booking booking = repository.lockById(id).orElseThrow(() -> new BookingNotFoundException(id));
        if (!booking.getEmployeeId().equalsIgnoreCase(employeeId))
            throw new IllegalArgumentException("Booking does not belong to employee");
        if (booking.getStatus() == BookingStatus.PROCESSING)
            throw new BookingConflictException("Booking is currently processing; retry shortly");
        if (booking.getStatus() == BookingStatus.CANCELLED) return booking;
        reservations.release(id);
        booking.cancel(clock.instant());
        return booking;
    }

    public List<AdminSeatClient.AdminSeat> availableSeats(String employeeId, String projectId, LocalDate date, CreateBookingRequest.BookingSlot slot) {
        SeatChoices choices = seatChoices(employeeId, projectId, date, slot);
        return choices.seats().stream()
                .filter(seat -> !choices.reserved().contains(seat.id()) && !choices.pending().contains(seat.id()))
                .toList();
    }

    public List<com.enterprise.seatbooking.api.FloorSeatResponse> floorSeats(String employeeId, String projectId,
            LocalDate date, CreateBookingRequest.BookingSlot slot) {
        SeatChoices choices = seatChoices(employeeId, projectId, date, slot);
        return choices.seats().stream()
                .map(seat -> {
                    String status = choices.reserved().contains(seat.id()) ? "BOOKED"
                            : choices.pending().contains(seat.id()) ? "HELD" : "AVAILABLE";
                    return new com.enterprise.seatbooking.api.FloorSeatResponse(
                            seat.id(), seat.seatNumber(), seat.seatCode(), seat.facilityId(), seat.facilityName(),
                            seat.blockName(), seat.floorName(), seat.zoneId(), seat.zoneName(), seat.projectCode(), seat.projectName(),
                            status, "AVAILABLE".equals(status), seat.x(), seat.y(), seat.rotationDegrees(),
                            seat.facing(), seat.podCode(), seat.mapAssetUri());
                }).toList();
    }

    private AdminSeatClient.AdminSeat requireEligibleSeat(String employeeId, String projectId, LocalDate date,
            CreateBookingRequest.BookingSlot slot, UUID seatId) {
        SeatChoices choices = seatChoices(employeeId, projectId, date, slot);
        return choices.seats().stream()
                .filter(seat -> seat.id().equals(seatId)
                        && !choices.reserved().contains(seat.id()) && !choices.pending().contains(seat.id()))
                .findFirst()
                .orElseThrow(() -> new BookingConflictException(
                        "Seat is not available. Choose an available project seat or a shared seat when project seats are full."));
    }

    private SeatChoices seatChoices(String employeeId, String projectId, LocalDate date,
            CreateBookingRequest.BookingSlot slot) {
        validateDate(date);
        String employeeProject = projectCodeFor(employeeId);
        List<String> conflictingSlots = slot == CreateBookingRequest.BookingSlot.FULL_DAY
                ? List.of("MORNING", "AFTERNOON") : List.of(slot.name());
        var reserved = reservations.reservedSeats(date, conflictingSlots).stream()
                .map(UUID::fromString).collect(java.util.stream.Collectors.toSet());
        var pending = repository.pendingSeatIds(date, slot.name());
        List<AdminSeatClient.AdminSeat> candidates = adminSeats.bookingCandidates(projectId, date);
        List<AdminSeatClient.AdminSeat> projectSeats = candidates.stream()
                .filter(seat -> employeeProject.equalsIgnoreCase(seat.projectCode())).toList();
        boolean projectSeatAvailable = projectSeats.stream()
                .anyMatch(seat -> !reserved.contains(seat.id()) && !pending.contains(seat.id()));
        List<AdminSeatClient.AdminSeat> eligible = projectSeatAvailable ? projectSeats : candidates.stream()
                .filter(seat -> employeeProject.equalsIgnoreCase(seat.projectCode()) || seat.projectCode() == null)
                .toList();
        return new SeatChoices(eligible, reserved, pending);
    }

    private record SeatChoices(List<AdminSeatClient.AdminSeat> seats, java.util.Set<UUID> reserved,
                               java.util.Set<UUID> pending) {}

    private void validateDate(LocalDate date) {
        LocalDate today = LocalDate.now(clock);
        if (date.isBefore(today) || date.isAfter(today.plusDays(1)))
            throw new IllegalArgumentException("Booking date must be today or tomorrow");
    }

    static String projectCodeFor(String employeeId) {
        if ("kumar@gmail.com".equalsIgnoreCase(employeeId)) return "CITI";
        if ("john@gmail.com".equalsIgnoreCase(employeeId)) return "CALIBO";
        if ("E1001".equalsIgnoreCase(employeeId)) return "CITI";
        throw new IllegalArgumentException("Employee is not configured for seat booking");
    }
}
