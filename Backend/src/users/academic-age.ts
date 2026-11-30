import { BadRequestException } from '@nestjs/common';

const peruDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function verifyAcademicAge(birthDate: Date | undefined, now = new Date()) {
  if (!birthDate)
    throw new BadRequestException('DNI de demostración desconocido. Usa uno de la guía académica.');
  const today = peruDate.format(now);
  const birth = birthDate.toISOString().slice(0, 10);
  const birthday = String(Number(birth.slice(0, 4)) + 18) + birth.slice(4);
  if (today < birthday)
    throw new BadRequestException('Debes tener al menos 18 años para registrarte.');
}
