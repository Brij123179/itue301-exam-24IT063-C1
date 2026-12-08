const appointmentEvents = require('../events/appointmentEvents');

/**
 * Registers the asynchronous SMS reminder listener once at server startup.
 * Errors are caught and logged so background processing never crashes the server.
 */
appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(
      `[REMINDER] start [${new Date().toISOString()}] Sending SMS reminder for ${appointmentNo} (${doctorName} on ${date} at ${timeSlot})`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done [${new Date().toISOString()}] SMS reminder delivered for ${appointmentNo}`
    );
  } catch (err) {
    console.error(`[REMINDER] error [${new Date().toISOString()}]`, err.message);
  }
});
