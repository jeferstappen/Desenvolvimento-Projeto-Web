/**
 * GlamGo - Serviço de Data e Horário em Tempo Real (GlamGoClock)
 * Sincroniza o relógio do aplicativo com a API /api/system/time (Horário Oficial de Brasília)
 * compensando latência de rede, atualizando relógios em tempo real a cada segundo
 * e fornecendo helpers de data/hora para calendários, agendas e bloqueio de horários passados.
 */

(function initGlamGoClock() {
  const TIMEZONE = 'America/Sao_Paulo';
  let offsetMs = 0;
  let lastKnownDateIso = null;
  let syncSource = 'client_clock';
  let tickTimer = null;

  function getParts(dateObj) {
    try {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      const map = {};
      for (const p of fmt.formatToParts(dateObj)) {
        if (p.type !== 'literal') map[p.type] = p.value;
      }
      return {
        year: parseInt(map.year, 10),
        month: parseInt(map.month, 10),
        day: parseInt(map.day, 10),
        hour: map.hour === '24' ? '00' : map.hour,
        minute: map.minute,
        second: map.second
      };
    } catch (e) {
      return {
        year: dateObj.getFullYear(),
        month: dateObj.getMonth() + 1,
        day: dateObj.getDate(),
        hour: String(dateObj.getHours()).padStart(2, '0'),
        minute: String(dateObj.getMinutes()).padStart(2, '0'),
        second: String(dateObj.getSeconds()).padStart(2, '0')
      };
    }
  }

  const GlamGoClock = {
    timezone: TIMEZONE,

    now() {
      return new Date(Date.now() + offsetMs);
    },

    getParts() {
      return getParts(this.now());
    },

    getYear() {
      return this.getParts().year;
    },

    getMonthIndex() {
      return this.getParts().month - 1;
    },

    getDay() {
      return this.getParts().day;
    },

    getTodayIso() {
      const p = this.getParts();
      return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
    },

    getOffsetDateIso(deltaDays = 0) {
      const p = this.getParts();
      const d = new Date(p.year, p.month - 1, p.day + deltaDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    getTodayBR() {
      const p = this.getParts();
      return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${p.year}`;
    },

    getTodayDayMonthBR() {
      const p = this.getParts();
      return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}`;
    },

    getMaxBookingDateParts() {
      const p = this.getParts();
      const maxD = new Date(p.year, p.month, p.day); // +1 mês
      return {
        year: maxD.getFullYear(),
        monthIndex: maxD.getMonth(),
        month: maxD.getMonth() + 1,
        day: maxD.getDate()
      };
    },

    getMaxBookingDateIso() {
      const m = this.getMaxBookingDateParts();
      return `${m.year}-${String(m.month).padStart(2, '0')}-${String(m.day).padStart(2, '0')}`;
    },

    getMaxBookingDateBR() {
      const m = this.getMaxBookingDateParts();
      return `${String(m.day).padStart(2, '0')}/${String(m.month).padStart(2, '0')}/${m.year}`;
    },

    getCurrentTimeHM() {
      const p = this.getParts();
      return `${p.hour}:${p.minute}`;
    },

    getCurrentTimeHMS() {
      const p = this.getParts();
      return `${p.hour}:${p.minute}:${p.second}`;
    },

    getSource() {
      return syncSource;
    },

    isPastTimeSlot(dateIso, hhmm) {
      if (!dateIso || !hhmm) return false;
      const todayIso = this.getTodayIso();
      if (dateIso < todayIso) return true;
      if (dateIso > todayIso) return false;
      const p = this.getParts();
      const nowMins = parseInt(p.hour, 10) * 60 + parseInt(p.minute, 10);
      const [h, m] = String(hhmm).split(':').map(Number);
      if (isNaN(h) || isNaN(m)) return false;
      return (h * 60 + m) <= nowMins;
    },

    updateDOMClocks() {
      const hm = this.getCurrentTimeHM();
      const hms = this.getCurrentTimeHMS();
      const dateBR = this.getTodayBR();
      const todayIso = this.getTodayIso();

      const phoneClock = document.getElementById('phone-status-clock');
      if (phoneClock) phoneClock.textContent = hm;

      const toolbarClock = document.getElementById('live-system-clock-badge');
      if (toolbarClock) toolbarClock.textContent = `🕒 ${dateBR} • ${hms}`;

      // Se virou meia-noite (mudança de dia), atualizar agenda/calendário automaticamente
      if (lastKnownDateIso && lastKnownDateIso !== todayIso) {
        lastKnownDateIso = todayIso;
        if (window.selectedAgendaDateIso) window.selectedAgendaDateIso = todayIso;
        if (window.agendaAnchorDateIso) window.agendaAnchorDateIso = todayIso;
        if (window.selectedSalaoAgendaDateIso) window.selectedSalaoAgendaDateIso = todayIso;
        if (window.salaoAgendaAnchorDateIso) window.salaoAgendaAnchorDateIso = todayIso;
        if (window.router) window.router.renderCurrentRoute();
      } else if (!lastKnownDateIso) {
        lastKnownDateIso = todayIso;
      }
    },

    async syncWithServer() {
      if (!window.API || !window.API.getSystemTime) return;
      try {
        const t0 = Date.now();
        const res = await window.API.getSystemTime(TIMEZONE);
        const t1 = Date.now();
        if (res && res.success && res.epochMs) {
          const rtt = Math.max(0, t1 - t0);
          offsetMs = (res.epochMs + Math.round(rtt / 2)) - t1;
          syncSource = res.source || 'server_clock';
          this.updateDOMClocks();
        }
      } catch (err) {
        console.warn('Clock sync fallback para horário do dispositivo:', err.message);
      }
    },

    startLiveClock() {
      this.updateDOMClocks();
      if (tickTimer) clearInterval(tickTimer);
      tickTimer = setInterval(() => this.updateDOMClocks(), 1000);
      this.syncWithServer();
      // Re-sincronizar com a API a cada 5 minutos
      setInterval(() => this.syncWithServer(), 5 * 60 * 1000);
    }
  };

  window.GlamGoClock = GlamGoClock;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => GlamGoClock.startLiveClock());
  } else {
    GlamGoClock.startLiveClock();
  }
})();
