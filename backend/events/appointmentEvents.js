const EventEmitter = require('events');

class AppointmentEventEmitter extends EventEmitter {}

module.exports = new AppointmentEventEmitter();
