const Event = require("../../src/models/Event");
const { buildEvent, daysFromNow } = require("./factories");

/** Three upcoming events and one past event, with different names, venues, categories and prices. */
exports.seedSearchEvents = () =>
  Event.create([
    buildEvent({ code: "ROCK", name: "Rock Night", venue: "City Arena", category: "concert", price: 500, date: daysFromNow(5) }),
    buildEvent({ code: "JAZZ", name: "Jazz Evening", venue: "Blue Hall", category: "concert", price: 300, date: daysFromNow(10) }),
    buildEvent({ code: "TECH", name: "Tech Summit", venue: "Expo Center", category: "conference", price: 1500, date: daysFromNow(20) }),
    buildEvent({ code: "OLD", name: "Old Rock Show", venue: "City Arena", category: "concert", price: 100, date: daysFromNow(-2) }),
  ]);