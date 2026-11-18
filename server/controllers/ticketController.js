import { getAttendeeTickets, checkInTicket } from '../services/ticketService.js';

export async function handleGetMyTickets(req, res, next) {
  try {
    const callerUserId = req.user.id;
    const tickets = await getAttendeeTickets(callerUserId);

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
    const { ticket_hash } = req.body;
    const callerRole = req.profile?.role || 'admin';
    const callerUserId = req.user.id;

    const result = await checkInTicket(ticket_hash, callerRole, callerUserId);

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}
