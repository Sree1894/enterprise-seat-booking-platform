package com.enterprise.seatadmin.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AllocationModels {
    private AllocationModels() {
    }

    public record ProjectRequest(@NotNull UUID organizationId, @NotBlank @Size(max = 64) String code,
                                 @NotBlank @Size(max = 200) String name, @Size(max = 64) String costCenter, LocalDate startDate,
                                 LocalDate endDate) {
    }

    public record ProjectView(UUID id, UUID organizationId, String code, String name, String costCenter, String status,
                              LocalDate startDate, LocalDate endDate, long version) {
    }

    public record AllocationRequest(@NotNull UUID facilityId, @NotEmpty @Size(max = 5000) List<UUID> seatIds,
                                    @NotBlank @Pattern(regexp = "DEDICATED|SHARED_POOL") String allocationType,
                                    @NotNull LocalDate effectiveFrom, LocalDate effectiveTo,
                                    @Size(max = 500) String reason) {
    }

    public record AllocationPreview(boolean valid, int requestedSeats, List<String> conflictingSeatCodes,
                                    List<String> unavailableSeatCodes) {
    }

    public record AllocationView(UUID id, UUID projectId, String projectCode, String projectName, UUID facilityId,
                                 String facilityName, String allocationType, int totalSeats, LocalDate effectiveFrom,
                                 LocalDate effectiveTo, String status, List<String> seatCodes, String createdBy,
                                 long version) {
    }

    public record AllocationSeatView(UUID seatId, String seatCode, String seatNumber, String zoneName,
                                     boolean released, Instant releasedAt, String releaseReason) {
    }

    public record SeatReleaseRequest(@NotEmpty @Size(max = 5000) List<UUID> seatIds,
                                     @NotBlank @Size(max = 500) String reason) {
    }
}
