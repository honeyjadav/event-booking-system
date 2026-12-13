import client from "./client";

export const searchEvents = (params) => client.get("/events/search", { params }).then((r) => r.data);
export const createEvent = (data) => client.post("/events", data).then((r) => r.data);
export const updateEvent = (id, data) => client.put(`/events/${id}`, data).then((r) => r.data);
export const deleteEvent = (id) => client.delete(`/events/${id}`);
export const addSeats = (id, seats) => client.post(`/events/${id}/add-seats`, { seats }).then((r) => r.data);
export const bookEvent = (id, tickets) => client.post(`/events/${id}/book`, { tickets }).then((r) => r.data);