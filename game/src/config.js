// Shared tuning numbers for Ridgeline GP: one place for the fixed step, race length, road
// geometry and unit conversions that every system reads.

/** Fixed simulation step (seconds). */
export const STEP = 1 / 60;
/** Laps in a race and in a championship round. */
export const RACE_LAPS = 3;
/** Cars on the grid: the player plus seven rivals. */
export const FIELD_SIZE = 8;
/** Half the tarmac width in metres; kerbs sit just outside it. */
export const ROAD_HALF_WIDTH = 8;
/** Kerb strip width in metres. */
export const KERB_WIDTH = 1.6;
/** Distance from the centre line to the barrier face. */
export const BARRIER_OFFSET = 13;
/** Half a car's width, used against the barriers. */
export const CAR_HALF_WIDTH = 1.05;
/** Radius used for car-to-car contact. */
export const CAR_RADIUS = 2.1;
/** Metres per second to kilometres per hour. */
export const KMH = 3.6;
/** Seconds of countdown: five red lights, one every LIGHT_INTERVAL, then they go out. */
export const LIGHT_INTERVAL = 0.7;
export const COUNTDOWN_TIME = LIGHT_INTERVAL * 5 + 0.6;
/** Championship points for P1..P8. */
export const POINTS_TABLE = [10, 8, 6, 5, 4, 3, 2, 1];
/** localStorage key for best laps and ghosts. */
export const SAVE_KEY = 'ridgeline-gp-save-v1';
