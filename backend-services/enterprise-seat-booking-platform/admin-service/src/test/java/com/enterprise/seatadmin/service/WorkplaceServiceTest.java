package com.enterprise.seatadmin.service;
import com.enterprise.seatadmin.common.Exceptions;import com.enterprise.seatadmin.repository.*;import org.junit.jupiter.api.*;import java.util.*;import static org.assertj.core.api.Assertions.*;import static org.mockito.Mockito.*;import static com.enterprise.seatadmin.dto.WorkplaceModels.*;
class WorkplaceServiceTest {
 private LocationRepository locations;private FacilityRepository facilities;private BlockRepository blocks;private FloorRepository floors;private ZoneRepository zones;private SeatRepository seats;private WorkplaceService service;
 @BeforeEach void setup(){locations=mock(LocationRepository.class);facilities=mock(FacilityRepository.class);blocks=mock(BlockRepository.class);floors=mock(FloorRepository.class);zones=mock(ZoneRepository.class);seats=mock(SeatRepository.class);service=new WorkplaceService(locations,facilities,blocks,floors,zones,seats);}
 @Test void rejectsReversedBulkRange(){var r=new BulkSeatRequest(UUID.randomUUID(),UUID.randomUUID(),UUID.randomUUID(),null,"CHE-",50,20,"DESK");assertThatThrownBy(()->service.bulkCreate(r,true)).isInstanceOf(Exceptions.BusinessRule.class);}
 @Test void rejectsMoreThanFiveThousandSeats(){var r=new BulkSeatRequest(UUID.randomUUID(),UUID.randomUUID(),UUID.randomUUID(),null,"CHE-",1,5001,"DESK");assertThatThrownBy(()->service.bulkCreate(r,true)).isInstanceOf(Exceptions.BusinessRule.class);}
 @Test void idLookupReturnsNotFound(){UUID id=UUID.randomUUID();when(seats.findById(id)).thenReturn(Optional.empty());assertThatThrownBy(()->service.seat(id)).isInstanceOf(Exceptions.NotFound.class);}
 @Test void rejectsFacilityDeletionWithActiveAllocations(){UUID id=UUID.randomUUID();when(facilities.countActiveAllocations(id)).thenReturn(1L);assertThatThrownBy(()->service.deleteFacility(id,0)).isInstanceOf(Exceptions.BusinessRule.class).hasMessageContaining("active project allocations");}
}
