// Vidhan Sabha facts that are not in the result files (phase 2, MLA list).

/** Official number of elected seats, only where it differs from the number of results we hold. Used for the majority mark. */
const OFFICIAL_SEATS: Record<string, number> = {
  meghalaya: 60, // seat 23 (Sohiong) is not in our data yet
};
export const houseSize = (stateSlug: string, results: number) => OFFICIAL_SEATS[stateSlug] ?? results;

/** The 5 Union Territories that elect MPs but have no Vidhan Sabha. */
export const NO_ASSEMBLY = new Set(['andaman-and-nicobar-islands', 'chandigarh', 'dadra-and-nagar-haveli-and-daman-and-diu', 'ladakh', 'lakshadweep']);

/** Seats whose result is not in mlas.json yet. A seat leaves this list by itself once its result is in the data. */
export const MISSING_MLA_SEATS = [{ stateSlug: 'meghalaya', state: 'Meghalaya', no: 23, seat: 'Sohiong', seatHi: 'सोहियोंग' }];
