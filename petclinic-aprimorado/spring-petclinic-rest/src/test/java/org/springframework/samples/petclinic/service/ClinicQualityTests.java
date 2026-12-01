package org.springframework.samples.petclinic.service;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.samples.petclinic.model.PetType;
import org.springframework.samples.petclinic.repository.*;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class ClinicQualityTests {
    @Test
    void duplicatePetTypeIsRejectedIgnoringCaseAndWhitespace() {
        PetTypeRepository types = mock(PetTypeRepository.class);
        ClinicServiceImpl clinic = new ClinicServiceImpl(mock(PetRepository.class), mock(VetRepository.class),
            mock(OwnerRepository.class), mock(VisitRepository.class), mock(SpecialtyRepository.class), types);
        PetType existing = new PetType();
        existing.setId(1); existing.setName("dog");
        when(types.findAll()).thenReturn(List.of(existing));
        PetType candidate = new PetType(); candidate.setName(" DOG ");
        assertThrows(DataIntegrityViolationException.class, () -> clinic.savePetType(candidate));
        verify(types, never()).save(candidate);
    }

    @Test
    void editingSamePetTypeIsAllowed() {
        PetTypeRepository types = mock(PetTypeRepository.class);
        ClinicServiceImpl clinic = new ClinicServiceImpl(mock(PetRepository.class), mock(VetRepository.class),
            mock(OwnerRepository.class), mock(VisitRepository.class), mock(SpecialtyRepository.class), types);
        PetType existing = new PetType(); existing.setId(1); existing.setName("dog");
        when(types.findAll()).thenReturn(List.of(existing));
        clinic.savePetType(existing);
        verify(types).save(existing);
    }
}
