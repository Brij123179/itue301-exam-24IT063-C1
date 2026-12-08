const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// Single shared instance across the backend
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
