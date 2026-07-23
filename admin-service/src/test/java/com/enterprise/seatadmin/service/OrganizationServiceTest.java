package com.enterprise.seatadmin.service;

import com.enterprise.seatadmin.common.Exceptions;
import com.enterprise.seatadmin.dto.WorkplaceModels.OrganizationRequest;
import com.enterprise.seatadmin.entity.OrganizationEntity;
import com.enterprise.seatadmin.repository.OrganizationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OrganizationServiceTest {
    private OrganizationRepository repository;
    private OrganizationService service;

    @BeforeEach
    void setUp() {
        repository = mock(OrganizationRepository.class);
        service = new OrganizationService(repository);
    }

    @Test
    void createsOrganizationWithActiveStatus() {
        when(repository.existsByCode("ACME")).thenReturn(false);
        when(repository.save(any())).thenAnswer(invocation -> {
            OrganizationEntity entity = invocation.getArgument(0);
            var create = entity.getClass().getSuperclass().getDeclaredMethod("create");
            create.setAccessible(true);
            create.invoke(entity);
            return entity;
        });

        var result = service.create(new OrganizationRequest("ACME", "ACME Technologies", "Asia/Kolkata"));

        assertThat(result.id()).isNotNull();
        assertThat(result.id().version()).isEqualTo(7);
        assertThat(result.status()).isEqualTo("ACTIVE");
    }

    @Test
    void rejectsDuplicateOrganizationCode() {
        when(repository.existsByCode("ACME")).thenReturn(true);
        assertThatThrownBy(() -> service.create(
                new OrganizationRequest("ACME", "ACME Technologies", "Asia/Kolkata")))
                .isInstanceOf(Exceptions.Conflict.class);
        verify(repository, never()).save(any());
    }

    @Test
    void returnsNotFoundForUnknownOrganization() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.get(id)).isInstanceOf(Exceptions.NotFound.class);
    }
}
