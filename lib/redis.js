import { createClient } from "redis";

export const redis = createClient({
  socket: {
    host: "127.0.0.1",
    port: 6379,
  },
});

redis.on("error", (err) => console.log("Redis Client Error", err));

await redis.connect(); // Must call connect() once
