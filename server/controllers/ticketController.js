
import {
  getAttendeeTickets,
  checkInTicket,
} from '../services/ticketService.js';

export async function handleGetMyTickets(req, res, next) {
  try {
    const tickets = await getAttendeeTickets(req.user.id);

    return res.status(200).json({
      success: true,
      data: tickets,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleCheckInTicket(req, res, next) {
  try {
    const ticketHash = req.body?.ticket_hash;
    const callerRole = req.profile?.role;
    const callerUserId = req.user?.id;

    const result = await checkInTicket(
      ticketHash,
      callerRole,
      callerUserId
    );

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}
