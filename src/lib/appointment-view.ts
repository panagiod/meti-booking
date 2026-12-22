/** Fields the signed-in client, instructor, and video UI need. No emails or payment secrets. */
export function toParticipantAppointment(appointment: {
  id: string;
  status: string;
  scheduledAt: Date;
  durationMin: number;
  totalCents: number;
  clientId: string;
  instructorId: string;
  serviceId: string;
  service: { id: string; name: string; durationMin: number; rescheduleHoursMin: number };
  instructor: { id: string; user: { name: string; image: string | null } };
  client: { id: string; name: string; image: string | null };
}) {
  return {
    id: appointment.id,
    status: appointment.status,
    scheduledAt: appointment.scheduledAt,
    durationMin: appointment.durationMin,
    totalCents: appointment.totalCents,
    clientId: appointment.clientId,
    instructorId: appointment.instructorId,
    serviceId: appointment.serviceId,
    service: {
      id: appointment.service.id,
      name: appointment.service.name,
      durationMin: appointment.service.durationMin,
      rescheduleHoursMin: appointment.service.rescheduleHoursMin,
    },
    instructor: {
      id: appointment.instructor.id,
      user: {
        name: appointment.instructor.user.name,
        image: appointment.instructor.user.image,
      },
    },
    client: {
      id: appointment.client.id,
      name: appointment.client.name,
      image: appointment.client.image,
    },
  };
}
