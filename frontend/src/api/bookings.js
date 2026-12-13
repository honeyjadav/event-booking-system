import client from "./client";

export const getMyBookings = () => client.get("/bookings/me").then((r) => r.data);
export const cancelBooking = (id) => client.post(`/bookings/${id}/cancel`).then((r) => r.data);