package com.recepcao.sistema.lembrete;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LembreteServiceTest {

    private final LembreteRepository repositorio = mock(LembreteRepository.class);
    private final LembreteService servico = new LembreteService(repositorio);

    private Lembrete lembrete(boolean feito) {
        Lembrete lembrete = new Lembrete("talita");
        lembrete.setDescricao("Buscar exame");
        lembrete.setDia(LocalDate.now());
        lembrete.setFeito(feito);
        when(repositorio.findById(1L)).thenReturn(Optional.of(lembrete));
        return lembrete;
    }

    @Test
    void cancelarTiraDosFeitosEMarcaCancelado() {
        Lembrete lembrete = lembrete(true);

        LembreteDados dados = servico.cancelar(1L);

        assertTrue(dados.cancelado());
        assertFalse(dados.feito());
        assertTrue(lembrete.isCancelado());
    }

    @Test
    void reabrirVoltaOCanceladoParaPendente() {
        Lembrete lembrete = lembrete(false);
        lembrete.setCancelado(true);

        LembreteDados dados = servico.reabrir(1L);

        assertFalse(dados.cancelado());
        assertFalse(dados.feito());
    }

    @Test
    void concluirOCanceladoDeixaSoFeito() {
        Lembrete lembrete = lembrete(false);
        lembrete.setCancelado(true);

        LembreteDados dados = servico.concluir(1L);

        assertTrue(dados.feito());
        assertFalse(dados.cancelado());
    }
}
