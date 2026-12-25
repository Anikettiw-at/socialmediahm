import pino from "pino";

// JSON logs: hosting dashboards inhe search/filter kar sakte hain. Tests LOG_LEVEL=silent rakhte hain
export const logger = pino({ level: process.env.LOG_LEVEL || "info" });
